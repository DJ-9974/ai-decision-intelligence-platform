import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { Sparkles, TrendingUp, AlertTriangle, ShieldAlert, CheckCircle2, ArrowRight, RefreshCw, Database, Layers, Info } from 'lucide-react';
import PageTransition from '../components/PageTransition';

export default function InsightsView() {
  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDatasets();
  }, []);

  useEffect(() => {
    if (selectedDatasetId) {
      loadInsights(selectedDatasetId);
    }
  }, [selectedDatasetId]);

  const fetchDatasets = async () => {
    try {
      setLoading(true);
      setError(null);
      const list = await apiRequest('/api/datasets', 'GET');
      setDatasets(list || []);
      if (list && list.length > 0) {
        setSelectedDatasetId(list[0].id);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch datasets.');
      setLoading(false);
    }
  };

  const loadInsights = async (datasetId) => {
    try {
      setLoading(true);
      setError(null);
      setInsights(null);
      const res = await apiRequest(`/api/insights/dataset/${datasetId}`, 'GET');
      if (res && res.length > 0) {
        setInsights(res[0]);
      } else {
        // If no insights generated yet for this dataset, auto-trigger generation
        await generateInsights(datasetId);
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch AI Insights for selected dataset.');
    } finally {
      setLoading(false);
    }
  };

  const generateInsights = async (datasetId) => {
    const targetId = datasetId || selectedDatasetId;
    if (!targetId) return;

    try {
      setGenerating(true);
      setError(null);
      const newInsight = await apiRequest(`/api/insights/dataset/${targetId}`, 'POST');
      setInsights(newInsight);
    } catch (err) {
      setError(err.message || 'Failed to generate AI Insights.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDatasetChange = (e) => {
    const id = Number(e.target.value);
    setSelectedDatasetId(id);
  };

  const activeDataset = datasets.find(d => d.id === selectedDatasetId);

  // Helper to parse array fields if returned as string
  const parseList = (field) => {
    if (!field) return [];
    if (Array.isArray(field)) return field;
    if (typeof field === 'string') {
      try {
        const parsed = JSON.parse(field);
        return Array.isArray(parsed) ? parsed : [parsed];
      } catch (e) {
        return [field];
      }
    }
    return [];
  };

  const keyFindingsList = parseList(insights?.keyFindings);
  const anomaliesList = parseList(insights?.anomalies);
  const riskIndicatorsList = parseList(insights?.riskIndicators);
  const recommendationsList = parseList(insights?.recommendations);

  return (
    <PageTransition>
      <div>
        {/* Top Header matching Reference Page 10 */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div className="meta-label">DETERMINISTIC SIGNALS</div>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.85rem', fontWeight: 800, color: '#FFF' }}>
              AI Insights
            </h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              Intelligent decision signals synthesized from your active dataset
            </p>
          </div>

          <div className="mobile-flex-col" style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            {/* Dataset Selector Dropdown */}
            {datasets.length > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%' }}>
                <Database size={16} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} />
                <select
                  className="mobile-full-width"
                  value={selectedDatasetId || ''}
                  onChange={handleDatasetChange}
                  style={{
                    background: 'rgba(15, 23, 42, 0.8)',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    color: '#FFF',
                    padding: '0.55rem 1rem',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: '0.85rem',
                    outline: 'none',
                    cursor: 'pointer',
                    width: '100%'
                  }}
                >
                  {datasets.map(d => (
                    <option key={d.id} value={d.id} style={{ background: '#0F172A', color: '#FFF' }}>
                      {d.originalFilename || d.filename} ({d.rowCount || 0} rows)
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              onClick={() => generateInsights(selectedDatasetId)}
              disabled={generating || loading || !selectedDatasetId}
              className="btn btn-primary btn-full-mobile"
              style={{ padding: '0.6rem 1.15rem', opacity: (generating || loading || !selectedDatasetId) ? 0.6 : 1, cursor: (generating || loading || !selectedDatasetId) ? 'not-allowed' : 'pointer' }}
            >
              <RefreshCw size={16} className={generating ? 'spin' : ''} style={{ marginRight: '0.4rem' }} />
              {generating ? 'Generating Insights...' : 'Generate New Insights'}
            </button>
          </div>
        </div>

        {/* Statistical Disclaimer Banner */}
        <div style={{ background: 'rgba(14, 165, 233, 0.08)', border: '1px solid rgba(14, 165, 233, 0.25)', padding: '0.85rem 1.15rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-cyan)', marginBottom: '1.5rem', fontSize: '0.825rem', display: 'flex', alignItems: 'flex-start', gap: '0.75rem', lineHeight: '1.5' }}>
          <Info size={18} style={{ flexShrink: 0, marginTop: '0.1rem' }} />
          <div>
            <strong>STATISTICAL DISCLAIMER:</strong> Empirical correlation (|r|) measures mathematical association between variables but does not establish causal direction or proven causality. Always validate operational mechanisms before attributing direct causation.
          </div>
        </div>

        {error && (
          <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-rose)', marginBottom: '1.5rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center' }}>
            <ShieldAlert size={16} style={{ marginRight: '0.5rem', flexShrink: 0 }} /> {error}
          </div>
        )}

        {/* Empty State: No Dataset Available */}
        {datasets.length === 0 && !loading && (
          <div className="vyqor-panel shadow-panel" style={{ padding: '3rem 2rem', textAlign: 'center' }}>
            <Database size={42} style={{ color: 'var(--text-muted)', marginBottom: '1rem', opacity: 0.5 }} />
            <h3 style={{ color: '#FFF', fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>No Dataset Selected</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', maxWidth: '480px', margin: '0 auto 1.5rem auto' }}>
              You do not have any active dataset uploaded. Please upload a dataset in Dataset Studio to generate AI Decision Intelligence insights.
            </p>
          </div>
        )}

        {/* Loading State */}
        {(loading || generating) && !insights && datasets.length > 0 && (
          <div className="vyqor-panel shadow-panel" style={{ padding: '3rem 2rem', textAlign: 'center' }}>
            <RefreshCw size={32} className="spin" style={{ color: 'var(--accent-cyan)', marginBottom: '1rem' }} />
            <h3 style={{ color: '#FFF', fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              {generating ? 'Generating AI Insights...' : 'Loading Intelligence Report...'}
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Evaluating statistical variance, Pearson correlation matrices, and data quality metrics for {activeDataset?.originalFilename}...
            </p>
          </div>
        )}

        {/* Real Dynamic Backend Insights Content */}
        {insights && (
          <div>
            {/* Executive Overview Header Card */}
            <div className="vyqor-panel shadow-panel" style={{ marginBottom: '2rem', borderColor: 'rgba(14, 165, 233, 0.3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Sparkles size={20} style={{ color: 'var(--accent-cyan)' }} />
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#FFF' }}>
                    {insights.title || `Executive Decision Intelligence Report: ${activeDataset?.originalFilename}`}
                  </h3>
                </div>
                {insights.createdAt && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Generated: {new Date(insights.createdAt).toLocaleString()}
                  </span>
                )}
              </div>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1.25rem' }}>
                {insights.summary}
              </p>

              {/* Data Quality & Metric Badges */}
              {insights.metrics && (
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '1rem' }}>
                  {insights.metrics.dataQualityScore && (
                    <div style={{ background: 'rgba(14, 165, 233, 0.1)', padding: '0.5rem 0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(14, 165, 233, 0.2)' }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block' }}>QUALITY SCORE</span>
                      <strong style={{ fontSize: '0.95rem', color: 'var(--accent-cyan)' }}>{insights.metrics.dataQualityScore}</strong>
                    </div>
                  )}
                  {insights.metrics.totalRecords !== undefined && (
                    <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.5rem 0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block' }}>TOTAL RECORDS</span>
                      <strong style={{ fontSize: '0.95rem', color: '#FFF' }}>{insights.metrics.totalRecords}</strong>
                    </div>
                  )}
                  {insights.metrics.attributesCount !== undefined && (
                    <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.5rem 0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block' }}>ATTRIBUTES</span>
                      <strong style={{ fontSize: '0.95rem', color: '#FFF' }}>{insights.metrics.attributesCount}</strong>
                    </div>
                  )}
                  {insights.metrics.missingValuesTotal !== undefined && (
                    <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.5rem 0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block' }}>MISSING VALUES</span>
                      <strong style={{ fontSize: '0.95rem', color: insights.metrics.missingValuesTotal > 0 ? 'var(--accent-amber)' : 'var(--accent-emerald)' }}>
                        {insights.metrics.missingValuesTotal}
                      </strong>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Section 1: Key Findings Grid matching Reference Page 10 */}
            <div style={{ marginBottom: '2.5rem' }}>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 700, color: '#FFF', marginBottom: '1rem' }}>
                Key Analytical Findings
              </h2>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
                {keyFindingsList.map((finding, idx) => {
                  const isCorr = finding.toLowerCase().includes('correlation');
                  const isDisclaimer = finding.toLowerCase().includes('disclaimer');

                  return (
                    <div key={idx} className="vyqor-panel shadow-panel" style={{ borderColor: isDisclaimer ? 'rgba(14, 165, 233, 0.3)' : undefined }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: isDisclaimer ? 'var(--accent-cyan)' : isCorr ? 'var(--accent-cyan)' : 'var(--accent-emerald)', marginBottom: '0.75rem' }}>
                        {isDisclaimer ? <Info size={18} /> : isCorr ? <Sparkles size={18} /> : <TrendingUp size={18} />}
                        <span className={`badge ${isDisclaimer ? 'badge-primary' : isCorr ? 'badge-primary' : 'badge-success'}`}>
                          {isDisclaimer ? 'STATISTICAL NOTICE' : isCorr ? 'PEARSON CORRELATION' : 'KEY OBSERVATION'}
                        </span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: '#E2E8F0', lineHeight: 1.6 }}>
                        {finding}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Section 2: Potential Risks & Anomalies Grid matching Reference Page 10 */}
            {(anomaliesList.length > 0 || riskIndicatorsList.length > 0) && (
              <div style={{ marginBottom: '2.5rem' }}>
                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 700, color: '#FFF', marginBottom: '1rem' }}>
                  Risk & Anomaly Indicators
                </h2>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
                  {anomaliesList.map((anomaly, idx) => (
                    <div key={`anom-${idx}`} className="vyqor-panel shadow-panel">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-rose)', marginBottom: '0.75rem' }}>
                        <AlertTriangle size={18} />
                        <span className="badge badge-danger">HIGH DISPERSION ANOMALY</span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                        {anomaly}
                      </p>
                    </div>
                  ))}

                  {riskIndicatorsList.map((risk, idx) => (
                    <div key={`risk-${idx}`} className="vyqor-panel shadow-panel">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-amber)', marginBottom: '0.75rem' }}>
                        <ShieldAlert size={18} />
                        <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.12)', color: 'var(--accent-amber)', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                          DATA QUALITY RISK
                        </span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                        {risk}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Section 3: Strategic Recommendations */}
            {recommendationsList.length > 0 && (
              <div>
                <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 700, color: '#FFF', marginBottom: '1rem' }}>
                  Strategic Recommendations
                </h2>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
                  {recommendationsList.map((rec, idx) => (
                    <div key={`rec-${idx}`} className="vyqor-panel shadow-panel">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-violet)', marginBottom: '0.75rem' }}>
                        <CheckCircle2 size={18} />
                        <span className="badge" style={{ background: 'rgba(139, 92, 246, 0.12)', color: 'var(--accent-violet)', border: '1px solid rgba(139, 92, 246, 0.3)' }}>
                          ACTION ITEM
                        </span>
                      </div>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                        {rec}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </PageTransition>
  );
}

