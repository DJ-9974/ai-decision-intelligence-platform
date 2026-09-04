import React, { useState, useEffect } from 'react';
import { apiRequest } from '../api/client';
import { ShieldCheck, UserCheck, Trash2, Edit2, ShieldAlert, CheckCircle2, XCircle, Search, Filter } from 'lucide-react';
import PageTransition from '../components/PageTransition';

export default function AdminConsole() {
  const [activeTab, setActiveTab] = useState('Users');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiRequest('/api/admin/users', 'GET');
      setUsers(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load user management table.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to delete this operator account?')) return;
    try {
      await apiRequest(`/api/admin/users/${id}`, 'DELETE');
      await loadUsers();
    } catch (err) {
      alert(err.message || 'Failed to delete user.');
    }
  };

  const filteredUsers = users.filter(u => {
    if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
    if (statusFilter === 'VERIFIED' && !u.emailVerified) return false;
    if (statusFilter === 'UNVERIFIED' && u.emailVerified) return false;
    return true;
  });

  return (
    <PageTransition>
      <div>
        {/* Top Header matching Reference Page 13 */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div className="meta-label">GOVERNANCE CONTROL</div>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.85rem', fontWeight: 800, color: '#FFF' }}>
            Admin Console
          </h1>
          <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Manage users and system
          </p>
        </div>

        {/* Tabs Bar */}
        <div className="vyqor-tabs-bar">
          <button className="vyqor-tab-item active">Users</button>
        </div>

        {/* Filters Row matching Reference Page 13 */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <select className="form-input" value={roleFilter} onChange={e => setRoleFilter(e.target.value)} style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem', width: 140 }}>
              <option value="ALL">All Roles</option>
              <option value="ADMIN">ADMIN</option>
              <option value="ANALYST">ANALYST</option>
              <option value="USER">USER</option>
            </select>

            <select className="form-input" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem', width: 140 }}>
              <option value="ALL">All Status</option>
              <option value="VERIFIED">Verified</option>
              <option value="UNVERIFIED">Unverified</option>
            </select>
          </div>

          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            Total Operators: <strong style={{ color: 'var(--accent-cyan)' }}>{filteredUsers.length}</strong>
          </div>
        </div>

        {error && (
          <div style={{ background: 'rgba(244, 63, 94, 0.12)', border: '1px solid rgba(244, 63, 94, 0.3)', padding: '0.85rem 1rem', borderRadius: 'var(--radius-sm)', color: 'var(--accent-rose)', marginBottom: '1.5rem', fontSize: '0.825rem' }}>
            <ShieldAlert size={16} style={{ marginRight: '0.4rem' }} /> {error}
          </div>
        )}

        {/* User Management Table Card matching Reference Page 13 */}
        <div className="vyqor-panel shadow-panel">
          <div className="table-container">
            <table className="custom-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Verified</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <div style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-violet))',
                          color: '#FFF',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}>
                          {(u.firstName || 'U')[0]}
                        </div>
                        <span style={{ fontWeight: 600, color: '#FFF' }}>
                          {u.firstName} {u.lastName}
                        </span>
                      </div>
                    </td>

                    <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{u.email}</td>

                    <td>
                      <span className={`badge ${u.role === 'ADMIN' ? 'badge-danger' : 'badge-primary'}`}>
                        {u.role}
                      </span>
                    </td>

                    <td>
                      <span className="badge badge-success">Active</span>
                    </td>

                    <td>
                      {u.emailVerified ? (
                        <span style={{ color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: '0.25rem', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                          <CheckCircle2 size={14} /> Yes
                        </span>
                      ) : (
                        <span style={{ color: 'var(--accent-amber)', display: 'flex', alignItems: 'center', gap: '0.25rem', fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                          <XCircle size={14} /> No
                        </span>
                      )}
                    </td>

                    <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>01 Sep 2026</td>

                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <button className="btn btn-secondary btn-sm" style={{ padding: '0.25rem 0.45rem' }}>
                          <Edit2 size={12} />
                        </button>

                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '0.25rem 0.45rem', color: 'var(--accent-rose)' }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer Pagination matching Reference Page 13 */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)', fontSize: '0.775rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            <div>Showing 1 to {filteredUsers.length} of {filteredUsers.length} users</div>
            <div style={{ display: 'flex', gap: '0.35rem' }}>
              <button className="btn btn-secondary btn-sm" style={{ padding: '0.2rem 0.5rem' }}>&lt;</button>
              <button className="btn btn-primary btn-sm" style={{ padding: '0.2rem 0.55rem' }}>1</button>
              <button className="btn btn-secondary btn-sm" style={{ padding: '0.2rem 0.5rem' }}>&gt;</button>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
