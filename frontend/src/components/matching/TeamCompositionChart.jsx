import { useTranslation } from 'react-i18next';

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const COLORS = {
  Beginner: 'var(--color-lime)',
  Intermediate: 'var(--color-coral)',
  Advanced: 'var(--color-indigo)',
};

export default function TeamCompositionChart({ distribution = {}, targets = [], capacity = 5 }) {
  const { t } = useTranslation();
  const targetMap = Object.fromEntries(targets.map((item) => [item.experience_level, item.desired_count]));

  return (
    <div style={{ marginTop: 12 }}>
      <p style={{ fontSize: '0.84rem', color: 'var(--color-muted)', marginBottom: 12 }}>
        {t('projects.composition_note')}
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {LEVELS.map((lvl) => {
          const current = distribution[lvl] || 0;
          const desired = targetMap[lvl];
          const maxVal = Math.max(capacity, desired || 1, current || 1);
          const pct = Math.min(100, Math.round((current / maxVal) * 100));

          return (
            <div key={lvl}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', marginBottom: 4 }}>
                <strong>{lvl}</strong>
                <span>
                  {current} current{desired !== undefined ? ` / ${desired} desired` : ''}
                </span>
              </div>
              <div style={{ height: 10, background: 'var(--color-cream)', borderRadius: 999, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    background: COLORS[lvl],
                    transition: 'width 0.3s ease',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
