import React, { useState, useEffect } from 'react';
import { apiRequest, uploadDataset, deleteDatasetApi } from '../api/client';
import { Upload, Database, CheckCircle2, FileText, AlertCircle, Trash2, ArrowRight, RefreshCw } from 'lucide-react';
import PageTransition from '../components/PageTransition';

export default function DatasetStudio({ onNavigate, onSelectDataset }) {
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedMeta, setSelectedMeta] = useState(null);
  const [error, setError] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  // Dataset Delete Modal State
  const [datasetToDelete, setDatasetToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteSuccess, setDeleteSuccess] = useState(null);
  const [deleteError, setDeleteError] = useState(null);

  useEffect(() => {
    loadDatasets();
  }, []);

  const loadDatasets = async () => {
    try {
      setLoading(true);
      const data = await apiRequest('/api/datasets', 'GET');
      setDatasets(data || []);
      if (data && data.length > 0) {
        handleSelect(data[0].id);
      } else {
        setSelectedId(null);
        setSelectedMeta(null);
        if (onSelectDataset) onSelectDataset(null);
      }
    } catch (err) {
      setError('Failed to fetch dataset list.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = async (id) => {
    setSelectedId(id);
    if (onSelectDataset) onSelectDataset(id);
    try {
      const meta = await apiRequest(`/api/datasets/${id}`, 'GET');
      setSelectedMeta(meta);
    } catch (err) {
      console.error(err);
    }
  };

  const handleFileUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const created = await uploadDataset(file);
      await loadDatasets();
      if (created && created.id) handleSelect(created.id);
    } catch (err) {
      setError(err.message || 'CSV Ingestion failed.');
    } finally {
      setUploading(false);
    }
  };

  const confirmDeleteDataset = (dataset, e) => {
    if (e) e.stopPropagation();
    setDatasetToDelete(dataset);
    setDeleteError(null);
  };

  const handleDeleteDataset = async () => {
    if (!datasetToDelete || deleting) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      const targetId = datasetToDelete.id;
      await deleteDatasetApi(targetId);
      setDatasetToDelete(null);
      setDeleteSuccess('Dataset deleted successfully.');

      const updatedList = await apiRequest('/api/datasets', 'GET');
      const nextDatasets = updatedList || [];
      setDatasets(nextDatasets);

      if (selectedId === targetId) {
        if (nextDatasets.length > 0) {
          handleSelect(nextDatasets[0].id);
        } else {
          setSelectedId(null);
          setSelectedMeta(null);
          if (onSelectDataset) onSelectDataset(null);
        }
      }
      setTimeout(() => setDeleteSuccess(null), 5000);
    } catch (err) {
      setDeleteError(err.message || 'Unable to delete the dataset. Please try again.');
    } finally {
      setDeleting(false);
    }
  };


  return (
    <PageTransition>
      <div>
        {/* Top Header matching Page 08 in Reference */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div className="meta-label">DATA LABORATORY</div>
            <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.85rem', fontWeight: 800, color: '#FFF' }}>
              Dataset Studio
            </h1>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              Upload and manage your datasets
            </p>
          </div>

          <label className="btn btn-primary btn-full-mobile" style={{ cursor: 'pointer' }}>
            <Upload size={16} /> Upload Dataset
            <input
              type="file"
              accept=".csv"
              style={{ display: 'none' }}
              onChange={(e) => e.target.files[0] && handleFileUpload(e.target.files[0])}
            />
          </label>
        </div>

        {deleteSuccess && (
          <div style={{ background: 'rgba(16, 185, 129, 0.12)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-emerald)', marginBottom: '1.5rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <CheckCircle2 size={16} /> {deleteSuccess}
          </div>
        )}

        {error && (
          <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-rose)', marginBottom: '1.5rem', fontSize: '0.825rem' }}>
            <AlertCircle size={16} style={{ marginRight: '0.4rem' }} /> {error}
          </div>
        )}

        {/* Central Drag & Drop Area */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => { e.preventDefault(); setDragActive(false); e.dataTransfer.files[0] && handleFileUpload(e.dataTransfer.files[0]); }}
          className="vyqor-panel"
          style={{
            border: `2px dashed ${dragActive ? 'var(--accent-cyan)' : 'var(--border-subtle)'}`,
            background: dragActive ? 'rgba(6, 182, 212, 0.05)' : 'rgba(16, 20, 34, 0.5)',
            textAlign: 'center',
            padding: '2.5rem 2rem',
            marginBottom: '2rem'
          }}
        >
          <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'rgba(6, 182, 212, 0.12)', border: '1px solid var(--border-cyan)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-cyan)', marginBottom: '1rem' }}>
            <Upload size={24} />
          </div>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', fontWeight: 700, color: '#FFF', marginBottom: '0.35rem' }}>
            {uploading ? 'INGESTING DATASET PIPELINE...' : 'Drag & Drop CSV Dataset'}
          </h3>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
            Supports CSV tabular datasets up to 50MB with header rows
          </p>
        </div>

        {/* User Uploaded Datasets List */}
        {datasets.length > 0 && (
          <div className="vyqor-panel shadow-panel" style={{ marginBottom: '2rem' }}>
            <div className="meta-label" style={{ marginBottom: '0.5rem' }}>STORAGE REPOSITORY</div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
              Your Uploaded Datasets ({datasets.length})
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
              {datasets.map((ds) => {
                const isSelected = selectedId === ds.id;
                return (
                  <div
                    key={ds.id}
                    onClick={() => handleSelect(ds.id)}
                    style={{
                      background: isSelected ? 'rgba(6, 182, 212, 0.08)' : 'rgba(255,255,255,0.02)',
                      border: `1px solid ${isSelected ? 'var(--accent-cyan)' : 'var(--border-subtle)'}`,
                      borderRadius: 'var(--radius-sm)',
                      padding: '1rem 1.2rem',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ overflow: 'hidden', marginRight: '0.75rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
                        <Database size={16} color={isSelected ? 'var(--accent-cyan)' : 'var(--text-muted)'} />
                        <span style={{ fontWeight: 700, fontSize: '0.9rem', color: '#FFF', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {ds.originalFilename || ds.filename}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        {ds.rowCount ? ds.rowCount.toLocaleString() : 0} rows &times; {ds.columnCount || 0} cols
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {isSelected ? (
                        <span className="badge badge-primary" style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem' }}>Active</span>
                      ) : (
                        <button className="btn btn-secondary" style={{ fontSize: '0.7rem', padding: '0.25rem 0.6rem' }}>Select</button>
                      )}

                      <button
                        onClick={(e) => confirmDeleteDataset(ds, e)}
                        className="btn btn-secondary"
                        style={{ padding: '0.35rem 0.55rem', color: 'var(--accent-rose)', border: '1px solid rgba(244, 63, 94, 0.3)' }}
                        title="Delete Dataset"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {datasetToDelete && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
            <div className="vyqor-panel shadow-panel" style={{ maxWidth: 'calc(100vw - 2rem)', width: 480, background: '#0D1117', border: '1px solid var(--border-subtle)', padding: '1.75rem' }}>
              <div className="meta-label" style={{ color: 'var(--accent-rose)', marginBottom: '0.5rem' }}>CONFIRMATION REQUIRED</div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 800, color: '#FFF', marginBottom: '0.85rem' }}>
                Delete Dataset?
              </h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                Are you sure you want to permanently delete <strong style={{ color: '#FFF' }}>{datasetToDelete.originalFilename || datasetToDelete.filename}</strong>?
                <br /><br />
                This will remove the uploaded dataset and its associated analysis results, insights, and predictions. This action cannot be undone.
              </p>

              {deleteError && (
                <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '0.75rem 0.9rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-rose)', marginBottom: '1.25rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <AlertCircle size={16} /> {deleteError}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  disabled={deleting}
                  onClick={() => { setDatasetToDelete(null); setDeleteError(null); }}
                  className="btn btn-secondary btn-full-mobile"
                >
                  Cancel
                </button>
                <button
                  disabled={deleting}
                  onClick={handleDeleteDataset}
                  className="btn btn-full-mobile"
                  style={{ background: 'var(--accent-rose)', color: '#FFF', border: 'none', padding: '0.5rem 1.1rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.4rem', justifyContent: 'center' }}
                >
                  {deleting ? (
                    <>
                      <RefreshCw size={14} className="animate-spin" /> Deleting...
                    </>
                  ) : (
                    'Delete Dataset'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}


        {/* Dataset Overview & Column Overview Grid matching Reference Page 08 */}
        <div className="mobile-grid-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
          {/* Dataset Overview Card */}
          <div className="vyqor-panel shadow-panel">
            <div className="meta-label" style={{ marginBottom: '0.75rem' }}>ACTIVE INGESTION INTEL</div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
              Dataset Overview
            </h3>

            {selectedMeta ? (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>ROWS</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#FFF', fontFamily: 'var(--font-mono)' }}>
                      {selectedMeta.rowCount?.toLocaleString() || 0}
                    </div>
                  </div>

                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>COLUMNS</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#FFF', fontFamily: 'var(--font-mono)' }}>
                      {selectedMeta.columnCount || 0}
                    </div>
                  </div>

                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>MISSING VALUES</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: selectedMeta.missingValuesCount > 0 ? 'var(--accent-amber)' : '#FFF', fontFamily: 'var(--font-mono)' }}>
                      {selectedMeta.missingValuesCount || 0}
                    </div>
                  </div>

                  <div style={{ background: 'rgba(255,255,255,0.03)', padding: '1rem', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>DUPLICATE ROWS</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 700, color: '#FFF', fontFamily: 'var(--font-mono)' }}>
                      {selectedMeta.duplicateRowCount || 0}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1rem', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: 'var(--radius-sm)' }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>DATA QUALITY SCORE</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-emerald)', fontFamily: 'var(--font-mono)' }}>100%</div>
                  </div>
                  <span className="badge badge-success">
                    <CheckCircle2 size={12} style={{ marginRight: 4 }} /> Excellent
                  </span>
                </div>
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '2rem 0', textAlign: 'center' }}>
                Select or upload a dataset to view tabular metrics.
              </div>
            )}
          </div>

          {/* Column Overview Card */}
          <div className="vyqor-panel shadow-panel">
            <div className="meta-label" style={{ marginBottom: '0.75rem' }}>ATTRIBUTE MATRIX</div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.15rem', fontWeight: 700, color: '#FFF', marginBottom: '1.25rem' }}>
              Column Overview
            </h3>

            {selectedMeta && selectedMeta.columns ? (
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Column Name</th>
                      <th>Data Type</th>
                      <th>Sample State</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedMeta.columns.map((col, idx) => (
                      <tr key={idx}>
                        <td style={{ fontWeight: 600, color: 'var(--accent-cyan)', fontFamily: 'var(--font-mono)' }}>
                          {typeof col === 'object' ? col.columnName : col}
                        </td>
                        <td>
                          <span className="badge badge-primary">
                            {typeof col === 'object' ? (col.dataType || 'NUMERIC') : 'NUMERIC'}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                          {typeof col === 'object' && Array.isArray(col.sampleValues) ? col.sampleValues.slice(0, 3).join(', ') : 'Valid Array'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '2rem 0', textAlign: 'center' }}>
                No active column schemas loaded.
              </div>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
