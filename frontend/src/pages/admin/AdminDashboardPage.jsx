import { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService';

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [students, setStudents] = useState([]);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');

  const [newSkill, setNewSkill] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [projForm, setProjForm] = useState({
    title: '',
    category: '',
    short_description: '',
    description: '',
    capacity: 5,
    status: 'Open',
  });

  const loadAll = async () => {
    setError('');
    try {
      const [ov, st, pr, sk, ca] = await Promise.all([
        adminService.getOverview(),
        adminService.getStudents(),
        adminService.getProjects(),
        adminService.getSkills(),
        adminService.getCategories(),
      ]);
      setOverview(ov.data);
      setStudents(st.data);
      setProjects(pr.data);
      setSkills(sk.data);
      setCategories(ca.data);
      if (!projForm.category && ca.data.length > 0) {
        setProjForm((prev) => ({ ...prev, category: ca.data[0].id }));
      }
    } catch {
      setError('Administrator permissions are required to view this dashboard.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleToggleStudent = async (student, field) => {
    await adminService.updateStudent(student.id, { [field]: !student[field] });
    loadAll();
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    if (!newSkill.trim()) return;
    await adminService.createSkill(newSkill.trim());
    setNewSkill('');
    loadAll();
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    await adminService.createCategory(newCategory.trim());
    setNewCategory('');
    loadAll();
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    await adminService.createProject(projForm);
    setProjForm({
      title: '',
      category: categories[0]?.id || '',
      short_description: '',
      description: '',
      capacity: 5,
      status: 'Open',
    });
    loadAll();
  };

  const handleProjectStatus = async (projectId, newStatus) => {
    await adminService.updateProject(projectId, { status: newStatus });
    loadAll();
  };

  if (error) return <div className="alert-error">{error}</div>;
  if (!overview) return <div className="card">Loading admin dashboard...</div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
        <h1>Admin Dashboard</h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {['overview', 'students', 'projects', 'taxonomy'].map((tKey) => (
            <button
              key={tKey}
              className={tab === tKey ? 'btn btn-primary' : 'btn btn-outline'}
              onClick={() => setTab(tKey)}
            >
              {tKey === 'overview' && 'Overview'}
              {tKey === 'students' && `Students (${students.length})`}
              {tKey === 'projects' && `Projects (${projects.length})`}
              {tKey === 'taxonomy' && 'Skills & Categories'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="grid">
          <div className="card"><h3>Total Students</h3><p style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--color-coral)' }}>{overview.total_students}</p></div>
          <div className="card"><h3>Verified Students</h3><p style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--color-indigo)' }}>{overview.verified_students}</p></div>
          <div className="card"><h3>Open Projects</h3><p style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--color-ink)' }}>{overview.open_projects} / {overview.total_projects}</p></div>
          <div className="card"><h3>Pending Applications</h3><p style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--color-coral)' }}>{overview.pending_applications}</p></div>
          <div className="card"><h3>Active Team Members</h3><p style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--color-indigo)' }}>{overview.active_memberships}</p></div>
        </div>
      )}

      {tab === 'students' && (
        <div className="card">
          <h3 style={{ marginBottom: 12 }}>KBU Student Accounts</h3>
          {students.map((s) => (
            <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid var(--color-border)', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <strong>{s.full_name || s.email}</strong>
                <p style={{ fontSize: '0.84rem', color: 'var(--color-muted)' }}>{s.email} • {s.faculty || 'No faculty'}</p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-outline" onClick={() => handleToggleStudent(s, 'is_verified')}>
                  {s.is_verified ? 'Verified ✓' : 'Verify'}
                </button>
                <button className="btn btn-outline" onClick={() => handleToggleStudent(s, 'is_active')}>
                  {s.is_active ? 'Active' : 'Disabled'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'projects' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <h3 style={{ marginBottom: 12 }}>Create New Project</h3>
            <form onSubmit={handleCreateProject} style={{ display: 'grid', gap: 10 }}>
              <input className="input" placeholder="Project Title" required value={projForm.title} onChange={(e) => setProjForm({ ...projForm, title: e.target.value })} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <select className="select" value={projForm.category} onChange={(e) => setProjForm({ ...projForm, category: e.target.value })}>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input type="number" min={1} max={20} className="input" value={projForm.capacity} onChange={(e) => setProjForm({ ...projForm, capacity: Number(e.target.value) })} />
                <select className="select" value={projForm.status} onChange={(e) => setProjForm({ ...projForm, status: e.target.value })}>
                  {['Draft', 'Open', 'Closed'].map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
              <input className="input" placeholder="Short description" required value={projForm.short_description} onChange={(e) => setProjForm({ ...projForm, short_description: e.target.value })} />
              <textarea className="textarea" rows={3} placeholder="Full description" required value={projForm.description} onChange={(e) => setProjForm({ ...projForm, description: e.target.value })} />
              <button className="btn btn-primary" style={{ justifySelf: 'start' }}>Create Project</button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ marginBottom: 12 }}>Manage Projects</h3>
            {projects.map((p) => (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid var(--color-border)', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <strong>{p.title}</strong>
                  <p style={{ fontSize: '0.84rem', color: 'var(--color-muted)' }}>{p.category_name} • {p.member_count}/{p.capacity} members</p>
                </div>
                <select className="select" style={{ width: 'auto' }} value={p.status} onChange={(e) => handleProjectStatus(p.id, e.target.value)}>
                  {['Draft', 'Open', 'Almost Full', 'Full', 'Closed', 'Completed'].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'taxonomy' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 18 }}>
          <div className="card">
            <h3>Admin-Managed Skills</h3>
            <form onSubmit={handleAddSkill} style={{ display: 'flex', gap: 8, margin: '12px 0' }}>
              <input className="input" placeholder="New skill name" value={newSkill} onChange={(e) => setNewSkill(e.target.value)} />
              <button className="btn btn-secondary">Add</button>
            </form>
            <div className="chip-row">
              {skills.map((s) => <span key={s.id} className="badge badge-neutral">{s.name}</span>)}
            </div>
          </div>

          <div className="card">
            <h3>Project Categories</h3>
            <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: 8, margin: '12px 0' }}>
              <input className="input" placeholder="New category name" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />
              <button className="btn btn-secondary">Add</button>
            </form>
            <div className="chip-row">
              {categories.map((c) => <span key={c.id} className="badge badge-open">{c.name}</span>)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
