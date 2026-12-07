import { useState } from 'react';
import { applicationService } from '../../services/applicationService';

export default function ApplicationModal({ project, onClose, onSuccess }) {
  const [preferredRole, setPreferredRole] = useState(project.roles?.[0]?.role_name || '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const { data } = await applicationService.submit({
        project_id: project.id,
        preferred_role: preferredRole,
        application_message: message,
      });
      onSuccess(data);
    } catch (err) {
      const d = err.response?.data;
      const msg =
        (Array.isArray(d) ? d[0] : null) ||
        d?.detail ||
        d?.application_message?.[0] ||
        'Could not submit application.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(32, 35, 46, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        zIndex: 1000,
      }}
    >
      <div className="card" style={{ width: '100%', maxWidth: 480 }}>
        <h2 style={{ marginBottom: 6 }}>Apply to {project.title}</h2>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.88rem', marginBottom: 16 }}>
          Your application will be reviewed before you are added to the team workspace.
        </p>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {project.roles?.length > 0 && (
            <div className="form-group">
              <label className="form-label">Preferred Role</label>
              <select
                className="select"
                value={preferredRole}
                onChange={(e) => setPreferredRole(e.target.value)}
              >
                {project.roles.map((r) => (
                  <option key={r.id} value={r.role_name}>{r.role_name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Application Message</label>
            <textarea
              className="textarea"
              rows={4}
              required
              minLength={10}
              placeholder="Explain your relevant skills and how you'd like to contribute..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
