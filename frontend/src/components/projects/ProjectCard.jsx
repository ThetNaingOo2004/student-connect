import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import SkillBadge from '../common/SkillBadge';
import { getLocalizedText } from '../../utils/localize';

export default function ProjectCard({ project, matchPercentage }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const fillPct = project.capacity > 0
    ? Math.min(100, Math.round((project.member_count / project.capacity) * 100))
    : 0;

  return (
    <Link
      to={`/projects/${project.id}`}
      className="card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 0,
        overflow: 'hidden',
        height: '100%',
        boxShadow: '0 8px 24px rgba(23, 23, 22, 0.08)',
        borderRadius: 'var(--radius-md)',
      }}
    >
      <div style={{ padding: '22px 22px 16px', flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <span className="eyebrow">{getLocalizedText(project.category_name, lang)}</span>
          <span className="badge badge-open">{getLocalizedText(project.status, lang)}</span>
        </div>

        <h3 style={{ fontSize: '1.35rem', marginBottom: 8 }}>
          {getLocalizedText(project.title, lang)}
        </h3>
        <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem', marginBottom: 14 }}>
          {getLocalizedText(project.short_description, lang)}
        </p>

        <div className="chip-row">
          {(project.required_skills || []).slice(0, 4).map((s) => (
            <SkillBadge
              key={s.id}
              name={s.name}
              level={getLocalizedText(s.preferred_level, lang)}
            />
          ))}
        </div>
      </div>

      <div style={{ padding: '14px 22px 18px', borderTop: '1px solid var(--color-border)', background: 'var(--color-cream)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', marginBottom: 8 }}>
          <span><strong>{project.member_count}/{project.capacity}</strong> members</span>
          {matchPercentage !== undefined ? (
            <span className="badge badge-match">{matchPercentage}% {t('projects.match', 'Match')}</span>
          ) : (
            project.application_deadline && <span>Due {project.application_deadline}</span>
          )}
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${fillPct}%` }} />
        </div>
      </div>
    </Link>
  );
}
