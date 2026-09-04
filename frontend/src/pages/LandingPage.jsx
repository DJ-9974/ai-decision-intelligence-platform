import React, { useRef, useState, useEffect } from 'react';
import { Cpu, ArrowRight, Upload, BarChart2, ShieldCheck, TrendingUp, Database, Brain, ArrowDown, CheckCircle2, AlertTriangle, Activity } from 'lucide-react';
import VYQORIntelligenceAnimation from '../components/VYQORIntelligenceAnimation';
import PageTransition from '../components/PageTransition';

export default function LandingPage({ onNavigateToLogin, onNavigateToRegister }) {
  const heroRef = useRef(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      if (!heroRef.current) return;
      const rect = heroRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      const scrollableRange = rect.height - viewportHeight;
      if (scrollableRange <= 0) return;
      const currentScroll = -rect.top;
      const progress = Math.max(0, Math.min(1, currentScroll / scrollableRange));
      setScrollProgress(progress);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <PageTransition>
      <div className="vyqor-landing-wrapper" style={{ background: '#04060A', minHeight: '100vh', color: '#F8FAFC' }}>
        
        {/* Global Minimal Public Navigation Header */}
        <header className="vyqor-navbar" style={{ background: 'rgba(4, 6, 10, 0.9)', backdropFilter: 'blur(16px)', position: 'sticky', top: 0, zIndex: 100, borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div style={{
              width: 32,
              height: 32,
              borderRadius: 'var(--radius-sm)',
              background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-cyan))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              boxShadow: '0 0 14px rgba(6, 182, 212, 0.35)'
            }}>
              <Cpu size={18} />
            </div>
            <span style={{
              fontFamily: 'var(--font-heading)',
              fontSize: '1.25rem',
              fontWeight: 800,
              letterSpacing: '0.04em',
              color: '#FFFFFF'
            }}>
              VYQOR
            </span>
          </div>

          {/* Minimal Public Navigation Links */}
          <nav className="vyqor-nav-links desktop-only" style={{ display: 'flex', gap: '2.25rem', fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-muted)' }}>
            <button
              onClick={() => scrollToSection('hero')}
              style={{ background: 'none', border: 'none', color: '#FFF', fontSize: '0.85rem', fontWeight: 500, cursor: 'pointer' }}
            >
              Product
            </button>
            <button
              onClick={() => scrollToSection('capabilities')}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 500, cursor: 'pointer' }}
            >
              Capabilities
            </button>
            <button
              onClick={() => scrollToSection('workflow')}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 500, cursor: 'pointer' }}
            >
              Workflow
            </button>
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <button
              onClick={onNavigateToLogin}
              className="btn btn-secondary"
              style={{ padding: '0.45rem 1.1rem', fontSize: '0.825rem' }}
            >
              Sign In
            </button>
            <button
              onClick={onNavigateToRegister}
              className="btn btn-primary"
              style={{ padding: '0.5rem 1.25rem', fontSize: '0.825rem' }}
            >
              Get Started <ArrowRight size={14} />
            </button>
          </div>
        </header>

        {/* 1. CINEMATIC HERO SECTION (Sticky ~380vh Container) */}
        <section
          ref={heroRef}
          id="hero"
          style={{
            position: 'relative',
            height: '380vh',
            background: '#04060A'
          }}
        >
          {/* Sticky Viewport (100vh) */}
          <div
            style={{
              position: 'sticky',
              top: 0,
              height: '100vh',
              width: '100%',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '1.5rem'
            }}
          >
            {/* SCENE 1: Brand & Message Overlay (fades out 0.20 -> 0.32) */}
            <div
              style={{
                position: 'relative',
                zIndex: 20,
                maxWidth: 860,
                width: '100%',
                margin: '0 auto',
                textAlign: 'center',
                opacity: scrollProgress <= 0.20 ? 1 : Math.max(0, 1 - (scrollProgress - 0.20) / 0.12),
                transform: `translateY(${scrollProgress <= 0.20 ? 0 : -25 * Math.min(1, (scrollProgress - 0.20) / 0.12)}px)`,
                transition: 'opacity 0.15s ease-out, transform 0.15s ease-out',
                pointerEvents: scrollProgress > 0.20 ? 'none' : 'auto'
              }}
            >
              <h1
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: 'clamp(1.75rem, 5vw, 3.4rem)',
                  fontWeight: 800,
                  lineHeight: 1.1,
                  letterSpacing: '-0.03em',
                  color: '#FFFFFF',
                  marginBottom: '0.85rem'
                }}
              >
                Intelligence Behind Every{' '}
                <span
                  style={{
                    background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-cyan), var(--accent-violet))',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent'
                  }}
                >
                  Decision
                </span>
              </h1>

              <p
                style={{
                  fontSize: 'clamp(0.9rem, 1.2vw, 1.1rem)',
                  color: 'var(--text-muted)',
                  lineHeight: 1.5,
                  maxWidth: 520,
                  margin: '0 auto 1.75rem'
                }}
              >
                Turn data into clearer decisions.
              </p>

              {/* Primary CTA */}
              <div>
                <button
                  onClick={onNavigateToRegister}
                  className="btn btn-primary btn-full-mobile"
                  style={{ padding: '0.75rem 2rem', fontSize: '0.9rem' }}
                >
                  Get Started <ArrowRight size={15} />
                </button>
              </div>
            </div>

            {/* SCENE 2: Dominant 300-Frame Animation Centerpiece (84vh) */}
            <div
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                transform: `translate(-50%, -50%) scale(${scrollProgress <= 0.20 ? 0.95 : Math.min(1.0, 0.95 + 0.05 * ((scrollProgress - 0.20) / 0.12))})`,
                width: 'calc(100% - 1.5rem)',
                maxWidth: 1320,
                height: '84vh',
                opacity: scrollProgress <= 0.20 ? 0 : Math.min(1.0, (scrollProgress - 0.20) / 0.12),
                transition: 'opacity 0.2s ease-out, transform 0.2s ease-out',
                zIndex: 10,
                pointerEvents: scrollProgress > 0.25 ? 'auto' : 'none'
              }}
            >
              <VYQORIntelligenceAnimation heroRef={heroRef} />
            </div>

            {/* Subtle Scroll Indicator */}
            <div
              style={{
                position: 'absolute',
                bottom: '1.75rem',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 25,
                opacity: Math.max(0, 1 - scrollProgress * 6.5),
                transition: 'opacity 0.2s ease-out',
                pointerEvents: scrollProgress > 0.12 ? 'none' : 'auto'
              }}
            >
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.675rem',
                  color: 'var(--text-muted)',
                  letterSpacing: '0.14em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  background: 'rgba(4, 6, 10, 0.85)',
                  backdropFilter: 'blur(8px)',
                  padding: '0.35rem 0.85rem',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid rgba(255, 255, 255, 0.08)'
                }}
              >
                <span>SCROLL TO EXPLORE</span>
                <ArrowDown size={12} />
              </div>
            </div>
          </div>
        </section>

        {/* 2. FROM DATA TO DECISION PIPELINE */}
        <section id="workflow" style={{ background: '#06080F', borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)', padding: '5rem 2rem' }}>
          <div style={{ maxWidth: 1200, margin: '0 auto' }}>
            <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-cyan)', letterSpacing: '0.15em', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                ARCHITECTURE
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.2rem', fontWeight: 800, color: '#FFF' }}>
                From Data to Decision
              </h2>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-muted)', maxWidth: 560, margin: '0.5rem auto 0' }}>
                A continuous mathematical pipeline converting raw dataset parameters into empirical decision support.
              </p>
            </div>

            {/* Connected Visual Pipeline */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1.25rem', position: 'relative' }}>
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-blue)', marginBottom: '0.3rem' }}>01 DATA</div>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '0.4rem' }}>Ingestion</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>CSV schema parsing, data type evaluation & missing cell detection.</p>
              </div>

              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-cyan)', marginBottom: '0.3rem' }}>02 ANALYSIS</div>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '0.4rem' }}>Correlation</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>Pearson correlation matrix & descriptive summary statistics.</p>
              </div>

              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-violet)', marginBottom: '0.3rem' }}>03 INSIGHT</div>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '0.4rem' }}>Synthesis</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>Automated signal detection, negative impact drags & risk indicators.</p>
              </div>

              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-emerald)', marginBottom: '0.3rem' }}>04 PREDICTION</div>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '0.4rem' }}>Forecasting</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>Regression modeling (R², MAE, RMSE) & Historical Error Bands.</p>
              </div>

              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-amber)', marginBottom: '0.3rem' }}>05 DECISION</div>
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '0.4rem' }}>Support</h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>Empirical action recommendations grounded in verified data math.</p>
              </div>
            </div>

            {/* Product Explanation Grid (Understand, Explain, Anticipate, Decide) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem', marginTop: '3.5rem' }}>
              <div style={{ padding: '1rem' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-cyan)', marginBottom: '0.3rem' }}>UNDERSTAND</div>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>Understand what is happening in your dataset parameters.</p>
              </div>

              <div style={{ padding: '1rem' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-cyan)', marginBottom: '0.3rem' }}>EXPLAIN</div>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>Identify relationships, trends, anomalies, risks, and signals.</p>
              </div>

              <div style={{ padding: '1rem' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-cyan)', marginBottom: '0.3rem' }}>ANTICIPATE</div>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>Use regression-based forecasting to predict future values.</p>
              </div>

              <div style={{ padding: '1rem' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-cyan)', marginBottom: '0.3rem' }}>DECIDE</div>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>Turn analytical signals into empirical decision support.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. REAL DATA PROOF */}
        <section id="proof" style={{ maxWidth: 1200, margin: '0 auto', padding: '5rem 2rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-cyan)', letterSpacing: '0.15em', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
              EMPIRICAL BENCHMARK
            </div>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.2rem', fontWeight: 800, color: '#FFF' }}>
              Empirical Decision Output Standard
            </h2>
            <p style={{ fontSize: '0.925rem', color: 'var(--text-muted)', maxWidth: 580, margin: '0.5rem auto 0' }}>
              Calculated directly from real dataset verification parameters.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.25rem', marginBottom: '2.5rem' }}>
            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem', borderLeft: '3px solid var(--accent-cyan)' }}>
              <div style={{ fontSize: '0.725rem', fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', marginBottom: '0.2rem' }}>VERIFIED EXAMPLE DATASET</div>
              <div style={{ fontSize: '1.65rem', fontFamily: 'var(--font-heading)', fontWeight: 800, color: '#FFF', marginBottom: '0.2rem' }}>12 Rows × 5 Cols</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <CheckCircle2 size={14} /> 100% Data Quality (0 Missing, 0 Duplicates)
              </div>
            </div>

            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem', borderLeft: '3px solid var(--accent-blue)' }}>
              <div style={{ fontSize: '0.725rem', fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', marginBottom: '0.2rem' }}>PEARSON CORRELATION</div>
              <div style={{ fontSize: '1.65rem', fontFamily: 'var(--font-heading)', fontWeight: 800, color: '#FFF', marginBottom: '0.2rem' }}>r = +1.000</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>
                ad_spend vs sales (Linearity)
              </div>
            </div>

            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem', borderLeft: '3px solid var(--accent-violet)' }}>
              <div style={{ fontSize: '0.725rem', fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', marginBottom: '0.2rem' }}>REGRESSION FIT</div>
              <div style={{ fontSize: '1.65rem', fontFamily: 'var(--font-heading)', fontWeight: 800, color: '#FFF', marginBottom: '0.2rem' }}>R² = 1.000</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                MAE = 357.76 &middot; RMSE = 427.07
              </div>
            </div>

            <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.5rem', borderLeft: '3px solid var(--accent-emerald)' }}>
              <div style={{ fontSize: '0.725rem', fontFamily: 'var(--font-mono)', color: 'var(--text-dim)', marginBottom: '0.2rem' }}>HISTORICAL ERROR BAND</div>
              <div style={{ fontSize: '1.65rem', fontFamily: 'var(--font-heading)', fontWeight: 800, color: '#FFF', marginBottom: '0.2rem' }}>± 1.96 × RMSE</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Transparent error bounds on forecasts
              </div>
            </div>
          </div>

          {/* Statistical Disclaimer */}
          <div style={{
            background: 'rgba(10, 14, 26, 0.75)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            padding: '1.15rem 1.4rem',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <AlertTriangle size={20} color="var(--accent-amber)" style={{ flexShrink: 0 }} />
            <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
              Correlation indicates statistical association; it does not establish causality. Operational decisions should combine VYQOR empirical predictions with domain knowledge.
            </div>
          </div>
        </section>

        {/* 4. REAL PRODUCT CAPABILITIES */}
        <section id="capabilities" style={{ background: '#06080F', borderTop: '1px solid var(--border-subtle)', padding: '5rem 2rem' }}>
          <div style={{ maxWidth: 1200, margin: '0 auto' }}>
            <div style={{ marginBottom: '3rem' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--accent-cyan)', letterSpacing: '0.15em', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                PLATFORM ENGINE
              </div>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '2.2rem', fontWeight: 800, color: '#FFF' }}>
                Engineered Capabilities
              </h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem' }}>
              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.6rem' }}>
                <Database size={22} color="var(--accent-cyan)" style={{ marginBottom: '0.75rem' }} />
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '0.4rem' }}>Dataset Studio</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>Upload CSV tabular datasets. Automated header parsing, data type classification, missing cell analysis, and duplicate detection.</p>
              </div>

              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.6rem' }}>
                <BarChart2 size={22} color="var(--accent-blue)" style={{ marginBottom: '0.75rem' }} />
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '0.4rem' }}>Quantitative Analysis</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>Computes complete Pearson correlation matrices, descriptive summary statistics (mean, std dev, min, max), and variance metrics.</p>
              </div>

              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.6rem' }}>
                <Activity size={22} color="var(--accent-violet)" style={{ marginBottom: '0.75rem' }} />
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '0.4rem' }}>AI Decision Signals</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>Synthesizes key correlation findings, identifies negative impact drags, and flags potential operational risk anomalies automatically.</p>
              </div>

              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.6rem' }}>
                <TrendingUp size={22} color="var(--accent-emerald)" style={{ marginBottom: '0.75rem' }} />
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '0.4rem' }}>Predictive Forecasting</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>Ordinary least squares regression models, model fitness metrics (R², MAE, RMSE), and Historical Error Bands (±1.96 × RMSE).</p>
              </div>

              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.6rem' }}>
                <ShieldCheck size={22} color="var(--accent-cyan)" style={{ marginBottom: '0.75rem' }} />
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '0.4rem' }}>Secure Auth</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>Spring Security 6 stateless JWT authentication, BCrypt password hashing, SMTP email verification, and email-OTP protection.</p>
              </div>

              <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-md)', padding: '1.6rem' }}>
                <Cpu size={22} color="var(--accent-amber)" style={{ marginBottom: '0.75rem' }} />
                <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '0.4rem' }}>Command Center</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>Dark cinematic workspace featuring variable node network fields, correlation heatmaps, interactive charts, and admin controls.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. SUBTLE ENGINEERING STACK NOTE */}
        <section style={{ borderTop: '1px solid var(--border-subtle)', padding: '3.5rem 2rem', background: '#04060A' }}>
          <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-dim)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              ENGINEERED WITH
            </div>

            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Java &middot; Spring Boot &middot; PostgreSQL &middot; React &middot; Docker
            </div>
          </div>
        </section>

        {/* 6. FINAL CTA */}
        <section style={{ background: '#06080F', borderTop: '1px solid var(--border-subtle)', padding: '6rem 2rem', textAlign: 'center' }}>
          <div style={{ maxWidth: 800, margin: '0 auto' }}>
            <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.8rem, 3.5vw, 2.8rem)', fontWeight: 800, color: '#FFF', lineHeight: 1.15, marginBottom: '1rem' }}>
              THE NEXT DECISION<br />
              STARTS WITH THE RIGHT DATA.
            </h2>
            <div style={{ fontFamily: 'var(--font-sans)', fontSize: '1rem', color: 'var(--text-muted)', marginBottom: '2rem' }}>
              VYQOR &middot; Intelligence Behind Every Decision
            </div>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={onNavigateToRegister}
                className="btn btn-primary"
                style={{ padding: '0.8rem 2rem', fontSize: '0.9rem' }}
              >
                Get Started
              </button>
              <button
                onClick={onNavigateToLogin}
                className="btn btn-secondary"
                style={{ padding: '0.8rem 1.75rem', fontSize: '0.9rem' }}
              >
                Sign In
              </button>
            </div>
          </div>
        </section>

        {/* MINIMAL FOOTER */}
        <footer style={{ borderTop: '1px solid var(--border-subtle)', padding: '2.5rem 2rem', background: '#04060A' }}>
          <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                <Cpu size={16} color="var(--accent-cyan)" />
                <span style={{ fontFamily: 'var(--font-heading)', fontSize: '1.05rem', fontWeight: 800, color: '#FFF' }}>
                  VYQOR
                </span>
              </div>
              <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
                Intelligence Behind Every Decision.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.825rem', color: 'var(--text-muted)' }}>
              <button onClick={() => scrollToSection('hero')} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>Product</button>
              <button onClick={() => scrollToSection('capabilities')} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>Capabilities</button>
              <button onClick={onNavigateToLogin} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>Sign In</button>
              <button onClick={onNavigateToRegister} style={{ background: 'none', border: 'none', color: 'var(--accent-cyan)', cursor: 'pointer', fontWeight: 600 }}>Get Started</button>
            </div>
          </div>
        </footer>

      </div>
    </PageTransition>
  );
}
