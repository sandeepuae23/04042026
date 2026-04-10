import React, { useEffect, useState } from 'react';
import api from '../../api/axios';

export default function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState('');
  const [actions, setActions] = useState([]);
  const [page, setPage] = useState(0);
  const limit = 50;

  const load = () => {
    const params = new URLSearchParams({ limit, offset: page * limit });
    if (actionFilter) params.set('action', actionFilter);
    api.get(`/audit/?${params}`)
      .then(r => { setLogs(r.data.logs); setTotal(r.data.total); })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    api.get('/audit/actions').then(r => setActions(r.data)).catch(() => {});
  }, []);

  useEffect(() => { load(); }, [page, actionFilter]);

  if (loading) return <div className="loading-center"><div className="spinner"/></div>;

  return (
    <div>
      <div className="metrics-grid" style={{ gridTemplateColumns:'repeat(2,1fr)', marginBottom:20 }}>
        <div className="metric-card">
          <div className="metric-label">Total Log Entries</div>
          <div className="metric-value">{total}</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Action Types</div>
          <div className="metric-value">{actions.length}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Activity Logs</span>
          <select className="form-control" style={{ width:180, padding:'5px 10px' }}
            value={actionFilter} onChange={e => { setActionFilter(e.target.value); setPage(0); }}>
            <option value="">All Actions</option>
            {actions.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Time</th><th>User</th><th>Action</th><th>Entity</th><th>Details</th><th>IP</th></tr>
            </thead>
            <tbody>
              {logs.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign:'center', color:'var(--gray-400)', padding:24 }}>
                  No audit logs recorded yet.
                </td></tr>
              )}
              {logs.map(l => (
                <tr key={l.id}>
                  <td style={{ fontSize:11, color:'var(--gray-400)', whiteSpace:'nowrap' }}>
                    {new Date(l.created_at).toLocaleString('en-GB',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})}
                  </td>
                  <td style={{ fontSize:12, fontWeight:500 }}>{l.user_name}</td>
                  <td><span className="badge badge-blue">{l.action}</span></td>
                  <td style={{ fontSize:12 }}>
                    {l.entity_type && `${l.entity_type} #${l.entity_id}`}
                  </td>
                  <td style={{ fontSize:11, color:'var(--gray-500)', maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {l.details || '—'}
                  </td>
                  <td style={{ fontSize:11, color:'var(--gray-400)' }}>{l.ip_address || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {total > limit && (
          <div style={{ padding:'12px 18px', display:'flex', justifyContent:'space-between', alignItems:'center',
                        borderTop:'1px solid var(--gray-100)' }}>
            <span style={{ fontSize:12, color:'var(--gray-400)' }}>
              Showing {page * limit + 1}-{Math.min((page + 1) * limit, total)} of {total}
            </span>
            <div style={{ display:'flex', gap:6 }}>
              <button className="btn btn-secondary btn-sm" disabled={page === 0}
                onClick={() => setPage(p => p - 1)}>Previous</button>
              <button className="btn btn-secondary btn-sm" disabled={(page + 1) * limit >= total}
                onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
