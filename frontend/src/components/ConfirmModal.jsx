import React from 'react';

export default function ConfirmModal({ title, message, confirmText, cancelText, onConfirm, onCancel, danger }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', zIndex: 10001 }}
      onClick={onCancel}>
      <div className="card" style={{ width: '100%', maxWidth: 420, animation: 'ai-slide-up 0.2s ease-out' }}
        onClick={e => e.stopPropagation()}>
        <div className="card-body" style={{ padding: '28px 24px' }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <div style={{
              width: 40, height: 40, borderRadius: '50%', flexShrink: 0,
              background: danger ? 'var(--danger-light)' : 'var(--primary-light)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
            }}>
              {danger ? '⚠' : 'ℹ'}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--gray-900)', marginBottom: 6 }}>
                {title || 'Confirm Action'}
              </div>
              <div style={{ fontSize: 13, color: 'var(--gray-500)', lineHeight: 1.5 }}>
                {message || 'Are you sure you want to proceed?'}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 20 }}>
            <button className="btn btn-secondary" onClick={onCancel}
              style={{ padding: '8px 20px' }}>
              {cancelText || 'Cancel'}
            </button>
            <button className={`btn ${danger ? 'btn-primary' : 'btn-primary'}`}
              onClick={onConfirm}
              style={{ padding: '8px 20px', background: danger ? 'var(--danger)' : undefined }}>
              {confirmText || 'Confirm'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
