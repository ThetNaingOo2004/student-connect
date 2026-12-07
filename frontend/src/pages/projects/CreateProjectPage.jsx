import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { projectService } from '../../services/projectService';
import { studentService } from '../../services/studentService';

export default function CreateProjectPage() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    category: '',
    short_description: '',
    description: '',
    goals: '',
    capacity: 5,
    roles: 'Frontend Developer, Backend Developer, UI/UX Designer',
    required_skill_ids: [],
    application_deadline: '',
    project_deadline: '',
  });

  useEffect(() => {
    Promise.all([
      projectService.categories().catch(() => ({ data: [] })),
      studentService.getSkills().catch(() => ({ data: [] })),
    ]).then(([catRes, skillRes]) => {
      const cats = catRes.data || [];
      setCategories(cats);
      setSkills(skillRes.data || []);
      if (cats.length > 0) {
        setForm((prev) => ({ ...prev, category: cats[0].id }));
      }
    });
  }, []);

  const toggleSkill = (id) => {
    const exists = form.required_skill_ids.includes(id);
    setForm({
      ...form,
      required_skill_ids: exists
        ? form.required_skill_ids.filter((x) => x !== id)
        : [...form.required_skill_ids, id],
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const { data } = await projectService.create(form);
      navigate(`/teams/${data.id}`);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          err.response?.data?.title?.[0] ||
          'Could not create project team. Check that the backend endpoint /api/projects/create/ is enabled.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: 780, margin: '0 auto' }}>
      <Link
        to="/projects"
        style={{ color: 'var(--color-burgundy)', fontWeight: 700, display: 'inline-block', marginBottom: 14 }}
      >
        ← Back to Projects
      </Link>

      <div className="card">
        <div className="eyebrow" style={{ marginBottom: 6 }}>New Team Studio</div>
        <h1 style={{ marginBottom: 6 }}>Create a Project & Team</h1>
        <p style={{ color: 'var(--color-muted)', marginBottom: 22, fontSize: '0.92rem' }}>
          Launch a KBU project, set open roles and required skills, and manage your team workspace and applications.
        </p>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Project / Team Title</label>
            <input
              className="input"
              required
              placeholder="e.g., KBU Smart Timetable Assistant"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select
                className="select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Team Capacity</label>
              <input
                type="number"
                min={2}
                max={20}
                className="input"
                value={form.capacity}
                onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Application Deadline</label>
              <input
                type="date"
                className="input"
                value={form.application_deadline}
                onChange={(e) => setForm({ ...form, application_deadline: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Short Summary</label>
            <input
              className="input"
              required
              maxLength={300}
              placeholder="Concise summary shown on discovery cards"
              value={form.short_description}
              onChange={(e) => setForm({ ...form, short_description: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Full Description</label>
            <textarea
              className="textarea"
              rows={4}
              required
              placeholder="Describe the project scope, deliverables, and team workflow..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Project Goals (Optional)</label>
            <input
              className="input"
              placeholder="Key milestones for this semester"
              value={form.goals}
              onChange={(e) => setForm({ ...form, goals: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Open Roles (comma-separated)</label>
            <input
              className="input"
              value={form.roles}
              onChange={(e) => setForm({ ...form, roles: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Required Skills</label>
            <div className="chip-row">
              {skills.map((s) => {
                const active = form.required_skill_ids.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={active ? 'badge badge-match' : 'badge badge-neutral'}
                    style={{ cursor: 'pointer' }}
                    onClick={() => toggleSkill(s.id)}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Creating Team...' : 'Create Team & Open Workspace'}
            </button>
            <Link to="/projects" className="btn btn-outline">Cancel</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
