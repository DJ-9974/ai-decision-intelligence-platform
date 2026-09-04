import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { Line, Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { BarChart2, Info, AlertTriangle, ShieldAlert, ArrowRight, Database, CheckCircle2, RefreshCw, FileText, Layers, TrendingUp } from 'lucide-react';
import PageTransition from '../components/PageTransition';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

export default function AnalysisView({ selectedDatasetId }) {
  const [activeTab, setActiveTab] = useState('Overview');
  const [datasets, setDatasets] = useState([]);
  const [activeDatasetId, setActiveDatasetId] = useState(null);
  const [datasetMeta, setDatasetMeta] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 1. Initial Load: Fetch dataset list
  useEffect(() => {
    initDatasetContext();
  }, [selectedDatasetId]);

  const initDatasetContext = async () => {
    try {
      setLoading(true);
      setError(null);
      const datasetList = await apiRequest('/api/datasets', 'GET');
      setDatasets(datasetList || []);

      if (datasetList && datasetList.length > 0) {
        const targetId = selectedDatasetId && datasetList.some(d => d.id === Number(selectedDatasetId))
          ? Number(selectedDatasetId)
          : datasetList[0].id;
        
        setActiveDatasetId(targetId);
        await loadAnalysisData(targetId);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError('Failed to fetch dataset list.');
      setLoading(false);
    }
  };

  // 2. Fetch Detailed Analysis & Metadata for Selected Dataset
  const loadAnalysisData = async (datasetId) => {
    try {
      setLoading(true);
      setError(null);

      // Fetch metadata details
      const meta = await apiRequest(`/api/datasets/${datasetId}`, 'GET');
      setDatasetMeta(meta);

      // Fetch analysis metrics
      let res;
      try {
        res = await apiRequest(`/api/analysis/dataset/${datasetId}`, 'POST');
      } catch (err) {
        res = await apiRequest(`/api/analysis/dataset/${datasetId}`, 'GET');
      }
      setStats(res);
    } catch (err) {
      setError(err.message || 'Failed to compute statistical analysis for dataset.');
    } finally {
      setLoading(false);
    }
  };

  const handleDatasetChange = async (e) => {
    const newId = Number(e.target.value);
    setActiveDatasetId(newId);
    await loadAnalysisData(newId);
  };

  const getHeatmapColor = (val) => {
    if (val === undefined || val === null) return 'rgba(255,255,255,0.05)';
    if (val === 1) return 'rgba(37, 99, 235, 0.85)';
    if (val > 0.5) return 'rgba(6, 182, 212, 0.7)';
    if (val > 0) return 'rgba(6, 182, 212, 0.3)';
    if (val < -0.5) return 'rgba(244, 63, 94, 0.7)';
    return 'rgba(244, 63, 94, 0.3)';
  };

  // Safe extraction of metrics
  const totalRows = stats?.totalRows || datasetMeta?.rowCount || 0;
  const totalCols = stats?.totalColumns || datasetMeta?.columnCount || 0;
  const missingCount = stats?.missingValuesCount || 0;
  const duplicateCount = stats?.duplicateRowsCount || 0;
  const qualityScore = totalRows * totalCols > 0
    ? Math.max(0, 100 - (missingCount / (totalRows * totalCols)) * 100).toFixed(1)
    : '100.0';

  const statsMap = stats?.summaryStats?.stats || stats?.summaryStats || stats?.stats || {};
  const statsEntries = typeof statsMap === 'object' ? Object.entries(statsMap).filter(([k]) => !['id', 'datasetId', 'datasetName', 'totalRows', 'totalColumns', 'missingValuesCount', 'duplicateRowsCount', 'createdAt', 'correlationMatrix', 'trends'].includes(k)) : [];
  const corrObj = stats?.correlationMatrix || {};
  const corrCols = corrObj.columns || (typeof corrObj.matrix === 'object' ? Object.keys(corrObj.matrix) : Object.keys(corrObj));
  const corrMatrix = corrObj.matrix || corrObj;

  // Extract trends map
  const trendsObj = stats?.trends || {};

  return (
    <PageTransition>
      <div>
        {/* Header & Dataset Selector Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div className="meta-label">QUANTITATIVE MATRIX</div>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.85rem', fontWeight: 800, color: '#FFF' }}>
              Statistical Analysis
            </h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              Ingest, compute and analyze dataset metrics
            </p>
          </div>

          {datasets.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <label className="form-label" style={{ marginBottom: 0 }}>Active Dataset:</label>
              <select className="form-input" value={activeDatasetId || ''} onChange={handleDatasetChange} style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem', maxWidth: 220 }}>
                {datasets.map(d => (
                  <option key={d.id} value={d.id}>{d.originalFilename || d.filename}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* 6 Sub-Tabs Bar */}
        <div className="vyqor-tabs-bar" style={{ marginBottom: '1.75rem' }}>
          {['Overview', 'Descriptive', 'Correlations', 'Distributions', 'Trends', 'Data Quality'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`vyqor-tab-item ${activeTab === tab ? 'active' : ''}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Error Banner */}
        {error && (
          <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-rose)', marginBottom: '1.5rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldAlert size={16} /> {error}
          </div>
        )}

        {/* Loading Spinner */}
        {loading && (
          <div className="vyqor-panel shadow-panel" style={{ padding: '3.5rem 2rem', textAlign: 'center', marginBottom: '1.5rem' }}>
            <RefreshCw size={32} color="var(--accent-cyan)" className="animate-spin" style={{ margin: '0 auto 1rem' }} />
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', color: '#FFF' }}>Computing Dataset Matrix & Statistics...</div>
          </div>
        )}

        {/* NO DATASET STATE */}
        {!loading && datasets.length === 0 && (
          <div className="vyqor-panel shadow-panel" style={{ padding: '3.5rem 2rem', textAlign: 'center' }}>
            <Database size={36} color="var(--accent-cyan)" style={{ margin: '0 auto 1rem' }} />
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: '#FFF', marginBottom: '0.5rem' }}>No Dataset Selected</h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Upload a CSV tabular dataset in Dataset Studio to generate statistical matrix analysis.</p>
          </div>
        )}

        {/* TAB 1: OVERVIEW */}
        {!loading && stats && activeTab === 'Overview' && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
              <div className="vyqor-panel shadow-panel">
                <div style={{ fontSize: '0.725rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>DATASET FILE</div>
                <div style={{ fontSize: '1.25rem', fontFamily: 'var(--font-heading)', fontWeight: 700, color: '#FFF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {stats.datasetName || datasetMeta?.originalFilename || 'Dataset'}
                </div>
              </div>

              <div className="vyqor-panel shadow-panel">
                <div style={{ fontSize: '0.725rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>DIMENSIONS</div>
                <div style={{ fontSize: '1.4rem', fontFamily: 'var(--font-heading)', fontWeight: 800, color: 'var(--accent-cyan)' }}>
                  {totalRows} Rows &times; {totalCols} Cols
                </div>
              </div>

              <div className="vyqor-panel shadow-panel">
                <div style={{ fontSize: '0.725rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>DATA QUALITY SCORE</div>
                <div style={{ fontSize: '1.4rem', fontFamily: 'var(--font-heading)', fontWeight: 800, color: 'var(--accent-emerald)' }}>
                  {qualityScore}%
                </div>
              </div>

              <div className="vyqor-panel shadow-panel">
                <div style={{ fontSize: '0.725rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>MISSING / DUPLICATES</div>
                <div style={{ fontSize: '1.4rem', fontFamily: 'var(--font-heading)', fontWeight: 800, color: missingCount > 0 ? 'var(--accent-amber)' : '#FFF' }}>
                  {missingCount} / {duplicateCount}
                </div>
              </div>
            </div>

            <div className="vyqor-panel shadow-panel">
              <div className="meta-label" style={{ marginBottom: '0.5rem' }}>EXECUTIVE INTELLIGENCE SUMMARY</div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '1rem' }}>
                Key Dataset Characteristics
              </h3>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <CheckCircle2 size={16} color="var(--accent-cyan)" />
                  <span>Verified tabular dataset <strong>{stats.datasetName || datasetMeta?.originalFilename}</strong> containing <strong>{totalRows}</strong> observations across <strong>{totalCols}</strong> attributes (<strong>{statsEntries.length}</strong> numerical metrics).</span>
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <CheckCircle2 size={16} color="var(--accent-emerald)" />
                  <span>Overall Data Integrity evaluated at <strong>{qualityScore}%</strong> quality score with <strong>{missingCount}</strong> missing cells and <strong>{duplicateCount}</strong> duplicate rows.</span>
                </li>
                {Object.keys(trendsObj).length > 0 && (
                  <li style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <TrendingUp size={16} color="var(--accent-blue)" />
                    <span>Identified active observation trends: <strong>{Object.entries(trendsObj).map(([k, v]) => `${k} (${v})`).join(', ')}</strong>.</span>
                  </li>
                )}
              </ul>
            </div>
          </div>
        )}

        {/* TAB 2: DESCRIPTIVE */}
        {!loading && stats && activeTab === 'Descriptive' && (
          <div className="vyqor-panel shadow-panel">
            <div className="meta-label" style={{ marginBottom: '0.5rem' }}>DESCRIPTIVE STATISTICAL METRICS</div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
              Descriptive Statistics
            </h3>

            {statsEntries.length > 0 ? (
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Attribute</th>
                      <th>Mean</th>
                      <th>Std Dev</th>
                      <th>Min</th>
                      <th>Median</th>
                      <th>Max</th>
                      <th>Missing %</th>
                    </tr>
                  </thead>
                  <tbody>
                    {statsEntries.map(([col, m], idx) => {
                      const mObj = typeof m === 'object' ? m : {};
                      const colMissing = mObj.missingCount || 0;
                      const missingPct = totalRows > 0 ? ((colMissing / totalRows) * 100).toFixed(1) : '0.0';
                      return (
                        <tr key={idx}>
                          <td style={{ fontWeight: 600, color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>{col}</td>
                          <td className="data-number">{mObj.mean !== undefined ? Number(mObj.mean).toLocaleString(undefined, { maximumFractionDigits: 2 }) : '-'}</td>
                          <td className="data-number">{mObj.stdDev !== undefined ? Number(mObj.stdDev).toLocaleString(undefined, { maximumFractionDigits: 2 }) : '-'}</td>
                          <td className="data-number">{mObj.min !== undefined ? Number(mObj.min).toLocaleString(undefined, { maximumFractionDigits: 2 }) : '-'}</td>
                          <td className="data-number">{mObj.median !== undefined ? Number(mObj.median).toLocaleString(undefined, { maximumFractionDigits: 2 }) : '-'}</td>
                          <td className="data-number">{mObj.max !== undefined ? Number(mObj.max).toLocaleString(undefined, { maximumFractionDigits: 2 }) : '-'}</td>
                          <td className="data-number">{missingPct}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '2rem 0', textAlign: 'center' }}>
                No numerical attributes found in the dataset for descriptive statistical analysis.
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CORRELATIONS */}
        {!loading && stats && activeTab === 'Correlations' && (
          <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
            <div className="vyqor-panel shadow-panel">
              <div className="meta-label" style={{ marginBottom: '0.5rem' }}>PEARSON CORRELATION MATRIX</div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
                Pearson Correlation Heatmap
              </h3>

              {corrCols && corrCols.length > 0 ? (
                <div className="table-container">
                  <table className="custom-table" style={{ textCenter: 'center' }}>
                    <thead>
                      <tr>
                        <th style={{ textAlign: 'left' }}>Variable</th>
                        {corrCols.map((c, i) => <th key={i} style={{ textAlign: 'center' }}>{c}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {corrCols.map((rowCol, rIdx) => (
                        <tr key={rIdx}>
                          <td style={{ textAlign: 'left', fontWeight: 600, color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>{rowCol}</td>
                          {corrCols.map((colCol, cIdx) => {
                            const val = corrMatrix[rowCol]?.[colCol] !== undefined ? corrMatrix[rowCol][colCol] : (corrMatrix[rowCol]?.[cIdx]);
                            return (
                              <td
                                key={cIdx}
                                style={{
                                  background: getHeatmapColor(val),
                                  color: '#FFFFFF',
                                  fontWeight: 700,
                                  fontFamily: 'var(--font-mono)',
                                  borderRadius: '3px'
                                }}
                              >
                                {val !== undefined && val !== null ? (val >= 0 ? `+${Number(val).toFixed(2)}` : Number(val).toFixed(2)) : '-'}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '2rem 0', textAlign: 'center' }}>
                  No correlation matrix available for dataset.
                </div>
              )}
            </div>

            {/* Statistical Disclaimer Panel */}
            <div className="vyqor-panel highlight-border" style={{ borderColor: 'rgba(245, 158, 11, 0.35)', background: 'rgba(245, 158, 11, 0.05)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-amber)', marginBottom: '0.85rem' }}>
                <AlertTriangle size={20} />
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em' }}>
                  STATISTICAL DISCLAIMER
                </span>
              </div>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-main)', lineHeight: 1.6 }}>
                Empirical correlation (|r|) measures mathematical association between variables but does not establish causal direction or proven causality.
              </p>
            </div>
          </div>
        )}

        {/* TAB 4: DISTRIBUTIONS */}
        {!loading && stats && activeTab === 'Distributions' && (
          <div className="vyqor-panel shadow-panel">
            <div className="meta-label" style={{ marginBottom: '0.5rem' }}>ATTRIBUTE VARIANCE & DISTRIBUTIONS</div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
              Numerical Variable Distribution Metrics
            </h3>

            {statsEntries.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
                {statsEntries.map(([col, m], idx) => {
                  const mObj = typeof m === 'object' ? m : {};
                  const barData = {
                    labels: ['Min', 'Mean', 'Median', 'Max'],
                    datasets: [
                      {
                        label: col,
                        data: [mObj.min || 0, mObj.mean || 0, mObj.median || 0, mObj.max || 0],
                        backgroundColor: ['rgba(37, 99, 235, 0.6)', 'rgba(6, 182, 212, 0.6)', 'rgba(139, 92, 246, 0.6)', 'rgba(16, 185, 129, 0.6)']
                      }
                    ]
                  };

                  return (
                    <div key={idx} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', padding: '1.25rem' }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent-cyan)', marginBottom: '0.75rem' }}>
                        {col}
                      </div>

                      <div style={{ height: 180, marginBottom: '1rem' }}>
                        <Bar
                          data={barData}
                          options={{
                            responsive: true,
                            maintainAspectRatio: false,
                            plugins: { legend: { display: false } },
                            scales: {
                              x: { grid: { display: false }, ticks: { color: '#64748B', font: { size: 10 } } },
                              y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748B', font: { size: 10 } } }
                            }
                          }}
                        />
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                        <div>Std Dev: <strong style={{ color: '#FFF' }}>{mObj.stdDev !== undefined ? Number(mObj.stdDev).toFixed(2) : '-'}</strong></div>
                        <div>Range: <strong style={{ color: '#FFF' }}>{(mObj.max - mObj.min || 0).toFixed(2)}</strong></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '2rem 0', textAlign: 'center' }}>
                No numerical attributes found in dataset for distribution plotting.
              </div>
            )}
          </div>
        )}

        {/* TAB 5: TRENDS */}
        {!loading && stats && activeTab === 'Trends' && (
          <div className="vyqor-panel shadow-panel">
            <div className="meta-label" style={{ marginBottom: '0.5rem' }}>OBSERVATION TRAJECTORIES</div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
              Numerical Attribute Trends Across Dataset
            </h3>

            {Object.keys(trendsObj).length > 0 ? (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                  {Object.entries(trendsObj).map(([col, trend], idx) => {
                    const isUp = trend.includes('UPWARD');
                    const isDown = trend.includes('DOWNWARD');
                    return (
                      <div key={idx} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', padding: '1rem' }}>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{col}</div>
                        <div style={{ fontSize: '1rem', fontWeight: 700, marginTop: '0.25rem', color: isUp ? 'var(--accent-emerald)' : (isDown ? 'var(--accent-rose)' : 'var(--accent-cyan)') }}>
                          {trend}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  Trends are evaluated across ordered rows in dataset <strong>{stats.datasetName || datasetMeta?.originalFilename}</strong>. Use <strong>Predictions</strong> view for linear regression forecasting with error bounds.
                </div>
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '2rem 0', textAlign: 'center' }}>
                Insufficient observation trends detected in dataset.
              </div>
            )}
          </div>
        )}

        {/* TAB 6: DATA QUALITY */}
        {!loading && stats && activeTab === 'Data Quality' && (
          <div className="vyqor-panel shadow-panel">
            <div className="meta-label" style={{ marginBottom: '0.5rem' }}>INTEGRITY AUDIT</div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
              Dataset Integrity & Quality Analysis
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '1.75rem' }}>
              <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: 'var(--radius-sm)', padding: '1.25rem' }}>
                <div style={{ fontSize: '0.725rem', color: 'var(--accent-emerald)', fontFamily: 'var(--font-mono)' }}>QUALITY SCORE</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--accent-emerald)', marginTop: '0.2rem' }}>{qualityScore}%</div>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', padding: '1.25rem' }}>
                <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>MISSING CELLS</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: missingCount > 0 ? 'var(--accent-rose)' : '#FFF', marginTop: '0.2rem' }}>{missingCount}</div>
              </div>

              <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', padding: '1.25rem' }}>
                <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>DUPLICATE ROWS</div>
                <div style={{ fontSize: '1.75rem', fontWeight: 800, color: duplicateCount > 0 ? 'var(--accent-amber)' : '#FFF', marginTop: '0.2rem' }}>{duplicateCount}</div>
              </div>
            </div>

            {/* Column Audit Table */}
            {datasetMeta && datasetMeta.columns ? (
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Column Name</th>
                      <th>Data Type</th>
                      <th>Missing Count</th>
                      <th>Quality Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {datasetMeta.columns.map((c, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 600, color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>{c.columnName}</td>
                        <td style={{ fontFamily: 'var(--font-mono)' }}>{c.dataType || 'STRING'}</td>
                        <td className="data-number">{c.missingCount || 0}</td>
                        <td>
                          <span className={`badge ${c.missingCount > 0 ? 'badge-danger' : 'badge-success'}`}>
                            {c.missingCount > 0 ? 'MISSING DATA' : 'CLEAN'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </PageTransition>
  );
}
