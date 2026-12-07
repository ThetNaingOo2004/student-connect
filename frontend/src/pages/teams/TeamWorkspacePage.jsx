import { getSafeExternalUrl } from '../../utils/safeUrl';
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { teamService } from '../../services/teamService';
import WorkspaceOrb3D from '../../components/3d/WorkspaceOrb3D';
import CardTilt3D from '../../components/3d/CardTilt3D';

const TASK_COLS = [
  { key: 'To Do', cls: 'todo' },
  { key: 'In Progress', cls: 'progress' },
  { key: 'Completed', cls: 'done' },
];

export default function TeamWorkspacePage() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [messages, setMessages] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [files, setFiles] = useState([]);
  const [links, setLinks] = useState([]);
  const [error, setError] = useState('');

  const [chatText, setChatText] = useState('');
  const [annForm, setAnnForm] = useState({ title: '', content: '' });
  const [taskForm, setTaskForm] = useState({ title: '', assigned_to: '', due_date: '' });
  const [linkForm, setLinkForm] = useState({ title: '', url: '' });

  const chatEndRef = useRef(null);

  const loadAll = async () => {
    setError('');
    try {
      const [ovRes, msgRes, taskRes, fileRes, linkRes] = await Promise.all([
        teamService.getOverview(projectId),
        teamService.getMessages(projectId),
        teamService.getTasks(projectId),
        teamService.getFiles(projectId),
        teamService.getLinks(projectId),
      ]);
      setOverview(ovRes.data);
      setMessages(msgRes.data);
      setTasks(taskRes.data);
      setFiles(fileRes.data);
      setLinks(linkRes.data);
    } catch (err) {
      setError(err.response?.data?.detail || 'You do not have access to this team workspace.');
    }
  };

  useEffect(() => {
    loadAll();
  }, [projectId]);

  useEffect(() => {
    if (tab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, tab]);

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    await teamService.sendMessage(projectId, chatText.trim());
    setChatText('');
    const { data } = await teamService.getMessages(projectId);
    setMessages(data);
  };

  const handlePostAnnouncement = async (e) => {
    e.preventDefault();
    await teamService.createAnnouncement(projectId, annForm);
    setAnnForm({ title: '', content: '' });
    loadAll();
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    await teamService.createTask(projectId, {
      title: taskForm.title,
      assigned_to: taskForm.assigned_to || null,
      due_date: taskForm.due_date || null,
    });
    setTaskForm({ title: '', assigned_to: '', due_date: '' });
    loadAll();
  };

  const handleTaskStatus = async (taskId, newStatus) => {
    await teamService.updateTask(projectId, taskId, { status: newStatus });
    loadAll();
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    await teamService.deleteTask(projectId, taskId);
    loadAll();
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      await teamService.uploadFile(projectId, file);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.file?.[0] || 'File upload failed.');
    }
  };

  const handleDownloadFile = async (fileObj) => {
    const res = await teamService.downloadFile(projectId, fileObj.id);
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileObj.original_filename;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleAddLink = async (e) => {
    e.preventDefault();
    await teamService.addLink(projectId, linkForm);
    setLinkForm({ title: '', url: '' });
    loadAll();
  };

  if (error && !overview) return <div className="alert-error">{error}</div>;
  if (!overview) return <div className="card">Loading workspace...</div>;

  return (
    <div>
      <Link
        to="/teams"
        style={{ color: 'var(--color-burgundy)', fontWeight: 700, display: 'inline-block', marginBottom: 14 }}
      >
        ← Back to My Teams
      </Link>

      <div className="editorial-banner" style={{ marginBottom: 22, gridTemplateColumns: '1fr', gap: 18, padding: '26px 28px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <WorkspaceOrb3D />
            <div>
              <span
                className="badge"
                style={{ background: 'var(--color-forest)', color: 'var(--color-cream)', marginBottom: 8 }}
              >
                3D Private Team Workspace
              </span>
              <h1>{overview.project.title}</h1>
              <p style={{ color: 'rgba(245, 218, 191, 0.82)', fontSize: '0.9rem', marginTop: 4 }}>
                {overview.members.length} Approved Members • {overview.task_stats.progress_percentage}% Tasks Complete
              </p>
            </div>
          </div>

          <div className="tab-bar">
            {[
              ['overview', 'Overview'],
              ['chat', `Chat (${messages.length})`],
              ['tasks', `Tasks (${tasks.length})`],
              ['files', `Files & Links (${files.length + links.length})`],
            ].map(([key, label]) => (
              <button
                key={key}
                className={`tab-pill ${tab === key ? 'active' : ''}`}
                onClick={() => setTab(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {tab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
          <CardTilt3D maxTilt={5}>
            <div className="card" style={{ height: '100%' }}>
              <h3>Team Progress</h3>
              <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem', marginTop: 6 }}>
                {overview.task_stats.completed} / {overview.task_stats.total} tasks completed ({overview.task_stats.progress_percentage}%)
              </p>
              <div className="progress-track" style={{ marginTop: 10 }}>
                <div
                  className="progress-fill"
                  style={{ width: `${overview.task_stats.progress_percentage}%` }}
                />
              </div>

              <h3 style={{ marginTop: 22 }}>Approved Team Members</h3>
              <div className="chip-row">
                {overview.members.map((m) => (
                  <Link key={m.id} to={`/students/${m.user_id}`} className="badge badge-neutral">
                    {m.full_name} {m.role ? `• ${m.role}` : ''}
                  </Link>
                ))}
              </div>
            </div>
          </CardTilt3D>

          <CardTilt3D maxTilt={5}>
            <div className="card" style={{ height: '100%' }}>
              <h3>Team Announcements</h3>
              <form onSubmit={handlePostAnnouncement} style={{ marginTop: 12, marginBottom: 16 }}>
                <input
                  className="input"
                  placeholder="Announcement title"
                  required
                  value={annForm.title}
                  onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                  style={{ marginBottom: 8 }}
                />
                <textarea
                  className="textarea"
                  rows={2}
                  placeholder="Write an update for your team..."
                  required
                  value={annForm.content}
                  onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })}
                  style={{ marginBottom: 8 }}
                />
                <button className="btn btn-secondary">Post Announcement</button>
              </form>

              {overview.announcements.length === 0 ? (
                <p style={{ fontSize: '0.88rem', color: 'var(--color-muted)' }}>No announcements yet.</p>
              ) : (
                overview.announcements.map((a) => (
                  <div key={a.id} style={{ padding: '12px 0', borderTop: '1px solid var(--color-border)' }}>
                    <strong>{a.title}</strong>
                    <p style={{ fontSize: '0.88rem', color: 'var(--color-muted)', marginTop: 2 }}>{a.content}</p>
                    <span style={{ fontSize: '0.76rem', color: 'var(--color-muted)' }}>
                      By {a.author_name} • {new Date(a.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </CardTilt3D>
        </div>
      )}

      {tab === 'chat' && (
        <div className="wa-chat-shell">
          <div className="wa-chat-header">
            <div className="wa-chat-avatar">
              {(overview.project.title || 'T').slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="wa-chat-header-title">{overview.project.title}</div>
              <div className="wa-chat-header-sub">
                {overview.members.map((m) => m.full_name).join(', ') || `${overview.members.length} members`}
              </div>
            </div>
          </div>

          <div className="wa-chat-body">
            {messages.length === 0 ? (
              <div className="wa-date-pill" style={{ margin: 'auto' }}>
                No messages yet. Start the team conversation below.
              </div>
            ) : (
              messages.map((m, idx) => {
                const isMine = m.sender === user?.id;
                const msgDate = new Date(m.created_at).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });
                const prevDate =
                  idx > 0
                    ? new Date(messages[idx - 1].created_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : null;
                const showDateDivider = msgDate !== prevDate;
                const showSender = !isMine && (idx === 0 || messages[idx - 1].sender !== m.sender || showDateDivider);

                return (
                  <div key={m.id} style={{ display: 'flex', flexDirection: 'column' }}>
                    {showDateDivider && <div className="wa-date-pill">{msgDate}</div>}
                    <div className={`wa-msg-row ${isMine ? 'mine' : 'other'}`}>
                      <div className={`wa-bubble ${isMine ? 'mine' : 'other'}`}>
                        {showSender && <div className="wa-sender-name">{m.sender_name}</div>}
                        <div>{m.message_text}</div>
                        <div className="wa-bubble-footer">
                          <span>
                            {new Date(m.created_at).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {isMine && <span className="wa-ticks">✓✓</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleSendChat} className="wa-composer">
            <input
              className="wa-composer-input"
              placeholder="Type a message..."
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
            />
            <button type="submit" className="wa-send-btn" aria-label="Send message">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
              </svg>
            </button>
          </form>
        </div>
      )}

      {tab === 'tasks' && (
        <div>
          <div className="card" style={{ marginBottom: 18 }}>
            <h3>Create Task</h3>
            <form
              onSubmit={handleCreateTask}
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginTop: 12 }}
            >
              <input
                className="input"
                placeholder="Task title"
                required
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              />
              <select
                className="select"
                value={taskForm.assigned_to}
                onChange={(e) => setTaskForm({ ...taskForm, assigned_to: e.target.value })}
              >
                <option value="">Unassigned</option>
                {overview.members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>{m.full_name}</option>
                ))}
              </select>
              <input
                type="date"
                className="input"
                value={taskForm.due_date}
                onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
              />
              <button className="btn btn-primary">Add Task</button>
            </form>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
            {TASK_COLS.map(({ key }) => {
              const colTasks = tasks.filter((t) => t.status === key);
              return (
                <div key={key} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h3>{key}</h3>
                    <span className="badge badge-neutral">{colTasks.length}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {colTasks.map((task) => (
                      <CardTilt3D key={task.id} maxTilt={6}>
                        <div style={{ padding: 14, background: 'var(--color-cream)', borderRadius: 10, border: '1px solid var(--color-border)' }}>
                          <strong style={{ fontSize: '0.94rem' }}>{task.title}</strong>
                          <p style={{ fontSize: '0.8rem', color: 'var(--color-muted)', marginTop: 4 }}>
                            {task.assigned_to_name || 'Unassigned'} {task.due_date ? `• Due ${task.due_date}` : ''}
                          </p>
                          <div style={{ display: 'flex', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
                            <select
                              className="select"
                              style={{ padding: '4px 8px', fontSize: '0.8rem', width: 'auto' }}
                              value={task.status}
                              onChange={(e) => handleTaskStatus(task.id, e.target.value)}
                            >
                              {TASK_COLS.map((c) => (
                                <option key={c.key} value={c.key}>{c.key}</option>
                              ))}
                            </select>
                            <button
                              className="btn btn-outline"
                              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                              onClick={() => handleDeleteTask(task.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </CardTilt3D>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'files' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
          <div className="card">
            <h3>Shared Files</h3>
            <div
              style={{
                border: '2px dashed var(--color-border-strong)',
                borderRadius: 12,
                padding: 18,
                textAlign: 'center',
                background: 'var(--color-cream)',
                margin: '12px 0',
              }}
            >
              <p style={{ fontSize: '0.86rem', color: 'var(--color-muted)', marginBottom: 8 }}>
                Upload project documents, slides, or images (max 10 MB)
              </p>
              <input type="file" onChange={handleFileUpload} />
            </div>
            {files.map((f) => (
              <div
                key={f.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 0',
                  borderTop: '1px solid var(--color-border)',
                }}
              >
                <div>
                  <strong style={{ fontSize: '0.9rem' }}>{f.original_filename}</strong>
                  <p style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>
                    {f.uploaded_by_name} • {(f.file_size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <button className="btn btn-outline" onClick={() => handleDownloadFile(f)}>
                  Download
                </button>
              </div>
            ))}
          </div>

          <div className="card">
            <h3>Shared Links</h3>
            <form onSubmit={handleAddLink} style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: '12px 0' }}>
              <input
                className="input"
                placeholder="Link title (e.g., Figma Design)"
                required
                value={linkForm.title}
                onChange={(e) => setLinkForm({ ...linkForm, title: e.target.value })}
              />
              <input
                type="url"
                className="input"
                placeholder="https://..."
                required
                value={linkForm.url}
                onChange={(e) => setLinkForm({ ...linkForm, url: e.target.value })}
              />
              <button className="btn btn-secondary">Share Link</button>
            </form>
            {links.map((l) => (
              <div key={l.id} style={{ padding: '10px 0', borderTop: '1px solid var(--color-border)' }}>
                <a
                  href={getSafeExternalUrl(l.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--color-burgundy)', fontWeight: 700 }}
                >
                  {l.title} ↗
                </a>
                <p style={{ fontSize: '0.78rem', color: 'var(--color-muted)' }}>
                  Shared by {l.shared_by_name}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
