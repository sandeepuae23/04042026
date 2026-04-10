import React, { useEffect, useState } from 'react';
import { approvalsAPI } from '../../api';
import ConfirmModal from '../../components/ConfirmModal';

const typeBadge = {
  course_publish: 'badge-blue',
  enrollment: 'badge-green',
  certificate: 'badge-yellow',
};

const typeLabel = {
  course_publish: 'Course Publish',
  enrollment: 'Enrollment',
  certificate: 'Certificate',
};

const statusBadge = {
  pending: 'badge-yellow',
  approved: 'badge-green',
  rejected: 'badge-red',
};

export default function ApprovalsPage() {
  const [tab, setTab] = useState('pending');
  const [pending, setPending] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmModal, setConfirmModal] = useState(null);

  const loadPending = () =>
    approvalsAPI.pending().then(r => setPending(r.data)).catch(() => {});

  const loadHistory = () =>
    approvalsAPI.history().then(r => setHistory(r.data)).catch(() => {});

  useEffect(() => {
    Promise.all([loadPending(), loadHistory()]).finally(() => setLoading(false));
  }, []);

  const handleApprove = (id) => {
    setConfirmModal({
      title: 'Approve Request',
      message: 'Are you sure you want to approve this request?',
      confirmText: 'Approve',
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          await approvalsAPI.approve(id);
          await Promise.all([loadPending(), loadHistory()]);
        } catch (err) {
          alert(err.response?.data?.detail || 'Failed to approve');
        }
      },
    });
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Enter rejection reason:');
    if (!reason) return;
    try {
      await approvalsAPI.reject(id, reason);
      await Promise.all([loadPending(), loadHistory()]);
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to reject');
    }
  };

  const fmtDate = (iso) => {
    if (!iso) return '--';
    return new Date(iso).toLocaleString('en-GB', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  };

  if (loading) return <div className="loading-center"><div className="spinner" /></div>;

  return (
    <div>
      <div className="metrics-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 20 }}>
        <div className="metric-card">
          <div className="metric-label">Pending Requests</div>
          <div className="metric-value">{pending.length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Approved</div>
          <div className="metric-value">{history.filter(h => h.status === 'approved').length}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Rejected</div>
          <div className="metric-value">{history.filter(h => h.status === 'rejected').length}</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <button
          className={`btn ${tab === 'pending' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
          onClick={() => setTab('pending')}
        >
          Pending ({pending.length})
        </button>
        <button
          className={`btn ${tab === 'history' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
          onClick={() => setTab('history')}
        >
          History ({history.length})
        </button>
      </div>

      {/* Pending Tab */}
      {tab === 'pending' && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Pending Approval Requests</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Requester</th>
                  <th>Target</th>
                  <th>Comments</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pending.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 24 }}>
                      No pending approval requests.
                    </td>
                  </tr>
                )}
                {pending.map(r => (
                  <tr key={r.id}>
                    <td>
                      <span className={`badge ${typeBadge[r.type] || 'badge-blue'}`}>
                        {typeLabel[r.type] || r.type}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, fontWeight: 500 }}>{r.requester_name}</td>
                    <td style={{ fontSize: 12 }}>{r.course_title}</td>
                    <td style={{ fontSize: 11, color: 'var(--gray-500)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.comments || '--'}
                    </td>
                    <td style={{ fontSize: 11, color: 'var(--gray-400)', whiteSpace: 'nowrap' }}>
                      {fmtDate(r.created_at)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-primary btn-sm" style={{ background: 'var(--success)', borderColor: 'var(--success)' }}
                          onClick={() => handleApprove(r.id)}>
                          Approve
                        </button>
                        <button className="btn btn-danger btn-sm"
                          onClick={() => handleReject(r.id)}>
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* History Tab */}
      {tab === 'history' && (
        <div className="card">
          <div className="card-header">
            <span className="card-title">Approval History</span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Requester</th>
                  <th>Target</th>
                  <th>Status</th>
                  <th>Reviewer</th>
                  <th>Comments</th>
                  <th>Reviewed</th>
                </tr>
              </thead>
              <tbody>
                {history.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: 'var(--gray-400)', padding: 24 }}>
                      No approval history yet.
                    </td>
                  </tr>
                )}
                {history.map(r => (
                  <tr key={r.id}>
                    <td>
                      <span className={`badge ${typeBadge[r.type] || 'badge-blue'}`}>
                        {typeLabel[r.type] || r.type}
                      </span>
                    </td>
                    <td style={{ fontSize: 12, fontWeight: 500 }}>{r.requester_name}</td>
                    <td style={{ fontSize: 12 }}>{r.course_title}</td>
                    <td>
                      <span className={`badge ${statusBadge[r.status] || ''}`}>
                        {r.status}
                      </span>
                    </td>
                    <td style={{ fontSize: 12 }}>{r.reviewer_name || '--'}</td>
                    <td style={{ fontSize: 11, color: 'var(--gray-500)', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.comments || '--'}
                    </td>
                    <td style={{ fontSize: 11, color: 'var(--gray-400)', whiteSpace: 'nowrap' }}>
                      {fmtDate(r.reviewed_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {confirmModal && <ConfirmModal {...confirmModal} onCancel={() => setConfirmModal(null)} />}
    </div>
  );
}
