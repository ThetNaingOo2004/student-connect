export default function SkillBadge({ name, level }) {
  const levelColor =
    level === 'Advanced'
      ? 'var(--color-indigo)'
      : level === 'Intermediate'
      ? 'var(--color-coral)'
      : 'var(--color-ink)';

  return (
    <span className="badge badge-neutral">
      <strong>{name}</strong>
      {level && <span style={{ color: levelColor }}>• {level}</span>}
    </span>
  );
}
