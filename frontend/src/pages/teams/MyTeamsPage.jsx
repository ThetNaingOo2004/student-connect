import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { teamService } from '../../services/teamService';

export default function MyTeamsPage() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    teamService
      .listMyTeams()
      .then(({ data }) => setTeams(data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="card">Loading your teams...</div>;

  return (
    <div>
      <h1 style={{ marginBottom: 16 }}>My Teams</h1>
      {teams.length === 0 ? (
        <div className="card">
          You are not an approved member of any team yet.{' '}
          <Link to="/projects" style={{ color: 'var(--color-indigo)', fontWeight: 600 }}>
            Browse open projects →
          </Link>
        </div>
      ) : (
        <div className="grid">
          {teams.map((team) => (
            <div key={team.id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span className="badge badge-open" style={{ marginBottom: 8 }}>{team.status}</span>
                <h3>{team.title}</h3>
                <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem', margin: '8px 0 14px' }}>
                  {team.short_description}
                </p>
              </div>
              <Link to={`/teams/${team.id}`} className="btn btn-primary" style={{ width: '100%' }}>
                Open Workspace
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
