import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { studentService } from '../../services/studentService';

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

export default function EditProfilePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [allSkills, setAllSkills] = useState([]);
  const [allInterests, setAllInterests] = useState([]);
  const [allRoles, setAllRoles] = useState([]);

  const [form, setForm] = useState({
    full_name: '',
    faculty: '',
    major: '',
    introduction: '',
    skills: [],
    interest_ids: [],
    preferred_role_ids: [],
  });

  const [selectedSkillId, setSelectedSkillId] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('Beginner');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      studentService.getMyProfile(),
      studentService.getSkills(),
      studentService.getInterests(),
      studentService.getRoles(),
    ]).then(([profRes, skillsRes, intRes, rolesRes]) => {
      const p = profRes.data;
      setAllSkills(skillsRes.data);
      setAllInterests(intRes.data);
      setAllRoles(rolesRes.data);
      setForm({
        full_name: p.full_name || '',
        faculty: p.faculty || '',
        major: p.major || '',
        introduction: p.introduction || '',
        skills: p.skills.map((s) => ({
          skill_id: s.skill_id,
          skill_name: s.skill_name,
          experience_level: s.experience_level,
        })),
        interest_ids: p.interests.map((i) => i.id),
        preferred_role_ids: p.preferred_roles.map((r) => r.id),
      });
    });
  }, []);

  const addSkill = () => {
    if (!selectedSkillId) return;
    const id = Number(selectedSkillId);
    if (form.skills.some((s) => s.skill_id === id)) return;
    const skillObj = allSkills.find((s) => s.id === id);
    if (!skillObj) return;
    setForm({
      ...form,
      skills: [
        ...form.skills,
        { skill_id: id, skill_name: skillObj.name, experience_level: selectedLevel },
      ],
    });
    setSelectedSkillId('');
  };

  const removeSkill = (skillId) => {
    setForm({ ...form, skills: form.skills.filter((s) => s.skill_id !== skillId) });
  };

  const toggleId = (field, id) => {
    const exists = form[field].includes(id);
    setForm({
      ...form,
      [field]: exists ? form[field].filter((x) => x !== id) : [...form[field], id],
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await studentService.updateMyProfile({
        full_name: form.full_name,
        faculty: form.faculty,
        major: form.major,
        introduction: form.introduction,
        skills: form.skills.map(({ skill_id, experience_level }) => ({
          skill_id,
          experience_level,
        })),
        interest_ids: form.interest_ids,
        preferred_role_ids: form.preferred_role_ids,
      });
      navigate('/profile');
    } catch {
      setError('Failed to save profile. Please check your inputs.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <h1 style={{ marginBottom: 18 }}>{t('profile.edit_title')}</h1>
      {error && <div className="alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">{t('auth.full_name')}</label>
          <input
            className="input"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">{t('profile.faculty')}</label>
            <input
              className="input"
              value={form.faculty}
              onChange={(e) => setForm({ ...form, faculty: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">{t('profile.major')}</label>
            <input
              className="input"
              value={form.major}
              onChange={(e) => setForm({ ...form, major: e.target.value })}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">{t('profile.bio')}</label>
          <textarea
            className="textarea"
            rows={3}
            value={form.introduction}
            onChange={(e) => setForm({ ...form, introduction: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label className="form-label">{t('profile.skills')}</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select
              className="select"
              style={{ flex: 2, minWidth: 160 }}
              value={selectedSkillId}
              onChange={(e) => setSelectedSkillId(e.target.value)}
            >
              <option value="">-- Select admin-managed skill --</option>
              {allSkills.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <select
              className="select"
              style={{ flex: 1, minWidth: 130 }}
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
            >
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>
            <button type="button" className="btn btn-secondary" onClick={addSkill}>
              {t('profile.add_skill')}
            </button>
          </div>
          <div className="chip-row">
            {form.skills.map((s) => (
              <span key={s.skill_id} className="badge badge-neutral">
                {s.skill_name} ({s.experience_level})
                <button
                  type="button"
                  onClick={() => removeSkill(s.skill_id)}
                  style={{ border: 'none', background: 'none', cursor: 'pointer', fontWeight: 700 }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">{t('profile.interests')}</label>
          <div className="chip-row">
            {allInterests.map((i) => {
              const active = form.interest_ids.includes(i.id);
              return (
                <button
                  key={i.id}
                  type="button"
                  className={active ? 'badge badge-match' : 'badge badge-neutral'}
                  style={{ cursor: 'pointer' }}
                  onClick={() => toggleId('interest_ids', i.id)}
                >
                  {i.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">{t('profile.roles')}</label>
          <div className="chip-row">
            {allRoles.map((r) => {
              const active = form.preferred_role_ids.includes(r.id);
              return (
                <button
                  key={r.id}
                  type="button"
                  className={active ? 'badge badge-open' : 'badge badge-neutral'}
                  style={{ cursor: 'pointer' }}
                  onClick={() => toggleId('preferred_role_ids', r.id)}
                >
                  {r.name}
                </button>
              );
            })}
          </div>
        </div>

        <button className="btn btn-primary" disabled={saving}>
          {saving ? '...' : t('profile.save_btn')}
        </button>
      </form>
    </div>
  );
}
