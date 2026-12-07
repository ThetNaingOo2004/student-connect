import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { studentService } from '../../services/studentService';
import SkillBadge from '../../components/common/SkillBadge';

export default function ProfilePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { userId } = useParams();
  const isOwn = !userId || Number(userId) === user?.id;

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProfile = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = isOwn
        ? await studentService.getMyProfile()
        : await studentService.getPublicProfile(userId);
      setProfile(data);
    } catch {
      setError('Could not load student profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [userId]);

  const handleFollowToggle = async () => {
    if (!profile) return;
    if (profile.is_following) {
      await studentService.unfollow(profile.user_id);
    } else {
      await studentService.follow(profile.user_id);
    }
    loadProfile();
  };

  if (loading) return <div className="card">Loading profile...</div>;
  if (error) return <div className="alert-error">{error}</div>;

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
        <div>
          <h1>{profile.full_name || profile.email}</h1>
          <p style={{ color: 'var(--color-muted)' }}>
            {profile.faculty || 'Faculty not set'} • {profile.major || 'Major not set'}
          </p>
          <div style={{ display: 'flex', gap: 16, marginTop: 10, fontSize: '0.9rem' }}>
            <span><strong>{profile.followers_count}</strong> {t('profile.followers')}</span>
            <span><strong>{profile.following_count}</strong> {t('profile.following')}</span>
          </div>
        </div>

        {isOwn ? (
          <Link to="/profile/edit" className="btn btn-primary">{t('profile.edit_btn')}</Link>
        ) : (
          <button className="btn btn-secondary" onClick={handleFollowToggle}>
            {profile.is_following ? t('profile.unfollow') : t('profile.follow')}
          </button>
        )}
      </div>

      {!isOwn && (
        <p style={{ fontSize: '0.82rem', color: 'var(--color-muted)', marginTop: 10 }}>
          {t('profile.follow_note')}
        </p>
      )}

      <hr style={{ margin: '20px 0', border: 'none', borderTop: '1px solid var(--color-border)' }} />

      <div style={{ marginBottom: 18 }}>
        <h3>{t('profile.bio')}</h3>
        <p style={{ marginTop: 6, color: 'var(--color-muted)' }}>
          {profile.introduction || 'No introduction added yet.'}
        </p>
      </div>

      <div style={{ marginBottom: 18 }}>
        <h3>{t('profile.skills')}</h3>
        <div className="chip-row">
          {profile.skills.length > 0 ? (
            profile.skills.map((s) => (
              <SkillBadge key={s.id} name={s.skill_name} level={s.experience_level} />
            ))
          ) : (
            <span style={{ color: 'var(--color-muted)', fontSize: '0.9rem' }}>No skills selected yet.</span>
          )}
        </div>
      </div>

      <div style={{ marginBottom: 18 }}>
        <h3>{t('profile.interests')}</h3>
        <div className="chip-row">
          {profile.interests.map((i) => (
            <span key={i.id} className="badge badge-neutral">{i.name}</span>
          ))}
        </div>
      </div>

      <div>
        <h3>{t('profile.roles')}</h3>
        <div className="chip-row">
          {profile.preferred_roles.map((r) => (
            <span key={r.id} className="badge badge-open">{r.name}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
