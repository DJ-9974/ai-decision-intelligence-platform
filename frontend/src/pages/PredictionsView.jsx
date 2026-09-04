import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js';
import { TrendingUp, ShieldAlert, Play, AlertCircle, RefreshCw } from 'lucide-react';
import PageTransition from '../components/PageTransition';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export default function PredictionsView({ selectedDatasetId }) {
  const [datasets, setDatasets] = useState([]);
  const [activeDatasetId, setActiveDatasetId] = useState(null);
  const [availableColumns, setAvailableColumns] = useState([]);
  const [predictor, setPredictor] = useState('');
  const [target, setTarget] = useState('');
  const [periods, setPeriods] = useState(5);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [predicting, setPredicting] = useState(false);
  const [error, setError] = useState(null);

  // 1. Initial Load: Fetch dataset list & column metadata
  useEffect(() => {
    initDatasetContext();
  }, [selectedDatasetId]);

  const initDatasetContext = async () => {
    try {
      setLoading(true);
      setError(null);
      setData(null);

      const datasetList = await apiRequest('/api/datasets', 'GET');
      setDatasets(datasetList || []);

      if (datasetList && datasetList.length > 0) {
        // Use selectedDatasetId if provided, else default to first dataset
        const targetId = selectedDatasetId && datasetList.some(d => d.id === Number(selectedDatasetId))
          ? Number(selectedDatasetId)
          : datasetList[0].id;
        
        setActiveDatasetId(targetId);
        await loadDatasetColumns(targetId);
      } else {
        setLoading(false);
      }
    } catch (err) {
      setError('Failed to fetch dataset list for prediction.');
      setLoading(false);
    }
  };

  // 2. Fetch Columns for Active Dataset & Filter Eligible Numeric Columns
  const loadDatasetColumns = async (datasetId) => {
    try {
      const meta = await apiRequest(`/api/datasets/${datasetId}`, 'GET');
      const cols = meta?.columns || [];
      setAvailableColumns(cols);

      // Determine eligible numerical columns (or fall back to all column names)
      const numericCols = cols.filter(c => {
        const type = (c.dataType || '').toUpperCase();
        return type.includes('NUM') || type.includes('INT') || type.includes('DOUBLE') || type.includes('FLOAT') || type.includes('DECIMAL') || type === '';
      });

      const colNames = (numericCols.length >= 2 ? numericCols : cols).map(c => c.columnName);

      if (colNames.length > 0) {
        // Select smart defaults: prefer 'ad_spend' or 'marketing_spend' for predictor, 'sales' or second col for target
        const defaultPredictor = colNames.find(c => c.toLowerCase().includes('spend') || c.toLowerCase().includes('market') || c.toLowerCase().includes('ad')) || colNames[0];
        const defaultTarget = colNames.find(c => (c.toLowerCase().includes('sales') || c.toLowerCase().includes('revenue')) && c !== defaultPredictor) || (colNames[1] || colNames[0]);

        setPredictor(defaultPredictor);
        setTarget(defaultTarget);

        // Execute prediction with valid default columns
        if (defaultPredictor && defaultTarget && defaultPredictor !== defaultTarget) {
          await executePrediction(datasetId, defaultPredictor, defaultTarget, 5);
        } else {
          setLoading(false);
        }
      } else {
        setError('No usable columns found in the active dataset.');
        setLoading(false);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load dataset column details.');
      setLoading(false);
    }
  };

  // 3. Handle Active Dataset Switch
  const handleDatasetChange = async (e) => {
    const newId = Number(e.target.value);
    setActiveDatasetId(newId);
    setData(null);
    setError(null);
    setLoading(true);
    await loadDatasetColumns(newId);
  };

  // 4. Handle Predictor/Target Change (Immediately clear stale results)
  const handlePredictorChange = (e) => {
    setPredictor(e.target.value);
    setData(null);
    setError(null);
  };

  const handleTargetChange = (e) => {
    setTarget(e.target.value);
    setData(null);
    setError(null);
  };

  // 5. Execute Prediction Request with Complete State Cleaning
  const executePrediction = async (
    datasetId = activeDatasetId,
    predictorCol = predictor,
    targetCol = target,
    numPeriods = periods
  ) => {
    if (!datasetId) {
      setError('No dataset selected.');
      setData(null);
      return;
    }

    if (!predictorCol || !targetCol) {
      setError('Please select both a predictor and a target column.');
      setData(null);
      return;
    }

    if (predictorCol === targetCol) {
      setError('Predictor and target columns must be different dataset variables.');
      setData(null);
      return;
    }

    try {
      setPredicting(true);
      setLoading(true);
      setError(null);
      setData(null); // CRITICAL: Clear previous result immediately

      const res = await apiRequest(`/api/predictions/dataset/${datasetId}`, 'POST', {
        predictorColumn: predictorCol,
        targetColumn: targetCol,
        forecastPeriods: Number(numPeriods)
      });

      if (res && (res.forecastPoints || res.forecast)) {
        setData(res);
        setError(null);
      } else {
        setData(null);
        setError('Prediction failed: Empty response payload received from server.');
      }
    } catch (err) {
      setData(null); // CRITICAL: Clear previous result on error
      setError(err.message || 'Linear regression model fitting failed.');
    } finally {
      setPredicting(false);
      setLoading(false);
    }
  };

  const handleRunClick = () => {
    executePrediction(activeDatasetId, predictor, target, periods);
  };

  // 6. Format Display Labels
  const targetDisplayName = (data?.targetColumn || target || 'Target').replace(/_/g, ' ');
  const formattedTargetTitle = targetDisplayName.charAt(0).toUpperCase() + targetDisplayName.slice(1);
  const dynamicForecastHeader = `${formattedTargetTitle} Forecast`;

  // Normalize forecast points array from API
  const forecastPointsList = data?.forecastPoints || data?.forecast || [];
  const metricsObj = data?.metrics || {};

  // Extract metric values safely with ZERO hardcoded fallback values
  const r2Value = metricsObj.rSquared !== undefined ? Number(metricsObj.rSquared).toFixed(2) : (data?.r2Score !== undefined ? data.r2Score.toFixed(2) : null);
  const maeValue = metricsObj.mae !== undefined ? Number(metricsObj.mae).toFixed(2) : (data?.mae !== undefined ? data.mae.toFixed(2) : null);
  const rmseValue = metricsObj.rmse !== undefined ? Number(metricsObj.rmse).toFixed(2) : (data?.rmse !== undefined ? data.rmse.toFixed(2) : null);
  const slopeValue = metricsObj.slope !== undefined ? Number(metricsObj.slope).toFixed(2) : (data?.slope !== undefined ? data.slope.toFixed(2) : null);
  const interceptValue = metricsObj.intercept !== undefined ? Number(metricsObj.intercept).toFixed(2) : (data?.intercept !== undefined ? data.intercept.toFixed(2) : null);

  // Build ChartJS Data dynamically strictly from valid result
  const chartData = {
    labels: forecastPointsList.map((f, i) => `P${f.step || i + 1}`),
    datasets: [
      {
        label: 'Historical Actuals',
        data: data?.historicalActuals ? data.historicalActuals.slice(-forecastPointsList.length) : [],
        borderColor: '#2563EB',
        backgroundColor: 'rgba(37, 99, 235, 0.15)',
        tension: 0.3
      },
      {
        label: `${formattedTargetTitle} Forecast`,
        data: forecastPointsList.map(f => f.predictedValue !== undefined ? f.predictedValue : f.forecastValue),
        borderColor: '#06B6D4',
        borderDash: [5, 5],
        tension: 0.3
      },
      {
        label: 'Upper Error Band (95%)',
        data: forecastPointsList.map(f => f.upperBound),
        borderColor: 'rgba(139, 92, 246, 0.45)',
        borderDash: [2, 2],
        pointRadius: 0
      },
      {
        label: 'Lower Error Band (95%)',
        data: forecastPointsList.map(f => f.lowerBound),
        borderColor: 'rgba(139, 92, 246, 0.45)',
        borderDash: [2, 2],
        pointRadius: 0
      }
    ]
  };

  return (
    <PageTransition>
      <div>
        {/* Top Header & Selector Bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div className="meta-label">PREDICTIVE FORECASTING</div>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.85rem', fontWeight: 800, color: '#FFF' }}>
              Prediction Horizon
            </h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              Forecast future outcomes with empirical confidence
            </p>
          </div>

          <div className="mobile-flex-col" style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Dataset Selector if multiple datasets exist */}
            {datasets.length > 1 && (
              <div className="mobile-full-width">
                <label className="form-label" style={{ marginBottom: '0.2rem' }}>Dataset</label>
                <select className="form-input mobile-full-width" value={activeDatasetId || ''} onChange={handleDatasetChange} style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}>
                  {datasets.map(d => (
                    <option key={d.id} value={d.id}>{d.originalFilename || d.filename}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="mobile-full-width">
              <label className="form-label" style={{ marginBottom: '0.2rem' }}>Predictor</label>
              <select className="form-input mobile-full-width" value={predictor} onChange={handlePredictorChange} style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}>
                {availableColumns.length > 0 ? (
                  availableColumns.map(c => (
                    <option key={c.columnName} value={c.columnName}>{c.columnName}</option>
                  ))
                ) : (
                  <>
                    <option value="marketing_spend">marketing_spend</option>
                    <option value="returns">returns</option>
                  </>
                )}
              </select>
            </div>

            <div className="mobile-full-width">
              <label className="form-label" style={{ marginBottom: '0.2rem' }}>Target</label>
              <select className="form-input mobile-full-width" value={target} onChange={handleTargetChange} style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}>
                {availableColumns.length > 0 ? (
                  availableColumns.map(c => (
                    <option key={c.columnName} value={c.columnName}>{c.columnName}</option>
                  ))
                ) : (
                  <>
                    <option value="sales">sales</option>
                    <option value="profit">profit</option>
                  </>
                )}
              </select>
            </div>

            <div className="mobile-full-width">
              <label className="form-label" style={{ marginBottom: '0.2rem' }}>Periods</label>
              <select className="form-input mobile-full-width" value={periods} onChange={e => setPeriods(e.target.value)} style={{ padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}>
                <option value={5}>5</option>
                <option value={10}>10</option>
              </select>
            </div>

            <button
              onClick={handleRunClick}
              disabled={predicting || loading}
              className="btn btn-primary btn-full-mobile"
              style={{ marginTop: '1.25rem', padding: '0.55rem 1.15rem', opacity: (predicting || loading) ? 0.7 : 1 }}
            >
              {predicting ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />} Run Prediction
            </button>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-rose)', marginBottom: '1.5rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.5rem', wordBreak: 'break-word' }}>
            <ShieldAlert size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Loading Spinner State */}
        {loading && (
          <div className="vyqor-panel shadow-panel" style={{ padding: '3.5rem 2rem', textAlign: 'center', marginBottom: '1.5rem' }}>
            <RefreshCw size={32} color="var(--accent-cyan)" className="animate-spin" style={{ margin: '0 auto 1rem' }} />
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', color: '#FFF' }}>Fitting Ordinary Least Squares Regression Model...</div>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>Evaluating paired observation vectors and computing error metrics.</p>
          </div>
        )}

        {/* Empty / Error State Notice (Rendered when prediction fails or no valid data exists) */}
        {!loading && (error || !data || forecastPointsList.length === 0) && (
          <div className="vyqor-panel shadow-panel" style={{ padding: '3.5rem 2rem', textAlign: 'center', marginBottom: '1.5rem' }}>
            <AlertCircle size={36} color="var(--accent-amber)" style={{ margin: '0 auto 1rem' }} />
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', fontWeight: 700, color: '#FFF', marginBottom: '0.5rem' }}>
              Prediction Unavailable
            </h3>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', maxWidth: 500, margin: '0 auto 1.25rem', lineHeight: 1.5 }}>
              Select a valid numeric predictor and target with sufficient paired data, then run prediction again.
            </p>
          </div>
        )}

        {/* 3 Result Grid Panels (ONLY rendered when a valid prediction result exists) */}
        {!loading && !error && data && forecastPointsList.length > 0 && (
          <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem' }}>
            {/* Panel 1: Model Performance */}
            <div className="vyqor-panel shadow-panel">
              <div className="meta-label" style={{ marginBottom: '0.5rem' }}>MODEL FITNESS</div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
                Model Performance
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>R² SCORE</div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>
                    {r2Value !== null ? r2Value : 'N/A'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>MAE</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#FFF', fontFamily: 'var(--font-mono)' }}>
                    {maeValue !== null ? maeValue : 'N/A'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>RMSE</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#FFF', fontFamily: 'var(--font-mono)' }}>
                    {rmseValue !== null ? rmseValue : 'N/A'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>SLOPE (m)</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#FFF', fontFamily: 'var(--font-mono)' }}>
                    {slopeValue !== null ? slopeValue : 'N/A'}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>INTERCEPT (c)</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#FFF', fontFamily: 'var(--font-mono)' }}>
                    {interceptValue !== null ? interceptValue : 'N/A'}
                  </div>
                </div>
              </div>
            </div>

            {/* Panel 2: Dynamic Target Forecast Line Chart */}
            <div className="vyqor-panel shadow-panel">
              <div className="meta-label" style={{ marginBottom: '0.5rem' }}>FORECAST TRAJECTORY</div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
                {dynamicForecastHeader}
              </h3>

              <div style={{ height: 280 }}>
                <Line
                  data={chartData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: {
                        display: true,
                        position: 'top',
                        labels: {
                          color: '#94A3B8',
                          font: { family: 'JetBrains Mono', size: 10 },
                          boxWidth: 10
                        }
                      }
                    },
                    scales: {
                      x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748B' } },
                      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748B' } }
                    }
                  }}
                />
              </div>
            </div>

            {/* Panel 3: Forecast Table + Error Band Disclaimer */}
            <div className="vyqor-panel shadow-panel">
              <div className="meta-label" style={{ marginBottom: '0.5rem' }}>PERIOD FORECAST MATRIX</div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.1rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
                Forecast Table
              </h3>

              <div className="table-container" style={{ marginBottom: '1rem' }}>
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Period</th>
                      <th>Predictor</th>
                      <th>Forecast</th>
                      <th>Lower</th>
                      <th>Upper</th>
                    </tr>
                  </thead>
                  <tbody>
                    {forecastPointsList.map((f, i) => {
                      const predVal = f.predictorValue !== undefined ? f.predictorValue : f.step;
                      const fVal = f.predictedValue !== undefined ? f.predictedValue : f.forecastValue;
                      return (
                        <tr key={i}>
                          <td style={{ fontWeight: 600, color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>P{f.step || i + 1}</td>
                          <td className="data-number">{predVal?.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                          <td className="data-number" style={{ fontWeight: 700, color: '#FFF' }}>{fVal?.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                          <td className="data-number" style={{ color: 'var(--text-muted)' }}>{f.lowerBound?.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                          <td className="data-number" style={{ color: 'var(--text-muted)' }}>{f.upperBound?.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.03)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', lineHeight: 1.5 }}>
                <strong style={{ color: 'var(--accent-cyan)' }}>Historical Error Band (&plusmn;1.96 &times; RMSE)</strong> indicates the transparent error range within which future observations are expected to fall based on model variance.
              </div>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  );
}
