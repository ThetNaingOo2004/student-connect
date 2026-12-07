import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { projectService } from '../../services/projectService';
import { studentService } from '../../services/studentService';
import ProjectCard from '../../components/projects/ProjectCard';
import CardTilt3D from '../../components/3d/CardTilt3D';

export default function ProjectDiscoveryPage() {
  const { t } = useTranslation();
  const [projects, setProjects] = useState([]);
  const [categories, setCategories] = useState([]);
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    q: '',
    category: '',
    skill: '',
    experience_level: '',
    status: '',
    available_only: false,
    sort: 'newest',
  });

  useEffect(() => {
    Promise.all([projectService.categories(), studentService.getSkills()]).then(([catRes, skillRes]) => {
      setCategories(catRes.data);
      setSkills(skillRes.data);
    });
  }, []);

  useEffect(() => {
    setLoading(true);
    setError('');
    const params = {};
    if (filters.q) params.q = filters.q;
    if (filters.category) params.category = filters.category;
    if (filters.skill) params.skill = filters.skill;
    if (filters.experience_level) params.experience_level = filters.experience_level;
    if (filters.status) params.status = filters.status;
    if (filters.available_only) params.available_only = 'true';
    if (filters.sort) params.sort = filters.sort;

    projectService
      .list(params)
      .then(({ data }) => setProjects(data.results || data))
      .catch(() => setError('Failed to load projects from the API.'))
      .finally(() => setLoading(false));
  }, [filters]);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div className="eyebrow">Explore KBU Campus</div>
          <h1>{t('projects.title')}</h1>
        </div>
        <Link to="/projects/new" className="btn btn-primary">+ Create Team</Link>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10 }}>
          <input
            className="input"
            placeholder={t('projects.search_placeholder')}
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value })}
          />
          <select
            className="select"
            value={filters.category}
            onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          >
            <option value="">{t('projects.all_categories')}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select
            className="select"
            value={filters.skill}
            onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
          >
            <option value="">{t('projects.all_skills')}</option>
            {skills.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <select
            className="select"
            value={filters.experience_level}
            onChange={(e) => setFilters({ ...filters, experience_level: e.target.value })}
          >
            <option value="">{t('projects.all_levels')}</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
          <select
            className="select"
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          >
            <option value="">{t('projects.all_statuses')}</option>
            <option value="Open">Open</option>
            <option value="Almost Full">Almost Full</option>
            <option value="Full">Full</option>
            <option value="Closed">Closed</option>
            <option value="Completed">Completed</option>
          </select>
          <select
            className="select"
            value={filters.sort}
            onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
          >
            <option value="newest">{t('projects.sort_newest')}</option>
            <option value="deadline">{t('projects.sort_deadline')}</option>
            <option value="capacity">{t('projects.sort_capacity')}</option>
          </select>
        </div>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: '0.9rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={filters.available_only}
            onChange={(e) => setFilters({ ...filters, available_only: e.target.checked })}
          />
          {t('projects.available_only')}
        </label>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {loading ? (
        <div className="card">Loading projects...</div>
      ) : projects.length === 0 ? (
        <div className="card">{t('projects.empty')}</div>
      ) : (
        <div className="grid">
          {projects.map((project) => (
            <CardTilt3D key={project.id} maxTilt={8}>
              <ProjectCard project={project} />
            </CardTilt3D>
          ))}
        </div>
      )}
    </div>
  );
}
