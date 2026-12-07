export default function MatchScore({ match }) {
  if (!match) return null;

  return (
    <div
      className="card"
      style={{
        background: '#F8F7FF',
        borderColor: 'var(--color-indigo)',
        marginTop: 18,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h3 style={{ color: 'var(--color-indigo)' }}>System Match Recommendation</h3>
          <p style={{ fontSize: '0.84rem', color: 'var(--color-muted)' }}>
            Recommendation only — membership still requires application review.
          </p>
        </div>
        <span className="badge badge-match" style={{ fontSize: '1rem', padding: '6px 14px' }}>
          {match.match_percentage}% Match
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 10, marginTop: 14 }}>
        <div className="badge badge-neutral">Skills: {match.skill_score}%</div>
        <div className="badge badge-neutral">Experience: {match.experience_score}%</div>
        <div className="badge badge-neutral">Role: {match.role_score}%</div>
        <div className="badge badge-neutral">Interests: {match.interest_score}%</div>
      </div>

      {match.reasons?.length > 0 && (
        <ul style={{ marginTop: 12, paddingLeft: 18, fontSize: '0.9rem' }}>
          {match.reasons.map((reason, idx) => (
            <li key={idx}>{reason}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
