import { useEffect, useState } from 'react';

const EMPTY = { course: '', title: '', body: '', author: '' };

export default function App() {
  const [notices, setNotices] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');

  async function load() {
    try {
      const infoRes = await fetch('/api/info');
      if (infoRes.ok) setInfo(await infoRes.json());

      const res = await fetch('/api/notices');
      if (!res.ok) throw new Error();
      setNotices(await res.json());
      setError('');
    } catch {
      setError('Could not load the notices. Is the database running?');
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(event) {
    event.preventDefault();
    try {
      const res = await fetch('/api/notices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error);
        return;
      }
      setForm(EMPTY);
      await load();
    } catch {
      setError('Could not post the notice.');
    }
  }

  const field = (name) => ({
    name,
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
    required: true,
  });

  return (
    <>
      <header className="hero">
        <div className="wrap">
          <p className="eyebrow">University announcements</p>
          <h1>Course Notice Board</h1>
          <p className="muted">A shared place for instructors to post updates and students to stay informed.</p>
        </div>
      </header>

      <main className="wrap layout">
        <form className="card" onSubmit={submit}>
          <p className="eyebrow">Instructor desk</p>
          <h2>Post a notice</h2>
          <p className="muted">Share a clear update with your course.</p>
          <label>
            Course
            <input {...field('course')} maxLength={20} placeholder="CET 322" />
          </label>
          <label>
            Title
            <input {...field('title')} maxLength={120} placeholder="What should students know?" />
          </label>
          <label>
            Message
            <textarea {...field('body')} maxLength={2000} rows={6} placeholder="Write the announcement..." />
          </label>
          <label>
            Author
            <input {...field('author')} maxLength={60} placeholder="Dr. Example" />
          </label>
          <button type="submit">Post</button>
        </form>

        <section>
          <div className="list-head">
            <p className="eyebrow">Latest updates</p>
            <h2>Notices</h2>
          </div>

          {error && <p className="error" role="alert">{error}</p>}

          {notices.length === 0 && !error && (
            <div className="card empty">
              <span className="empty-icon" aria-hidden="true">–</span>
              <div>
                <p>No notices yet</p>
                <p className="muted">New course announcements will appear here.</p>
              </div>
            </div>
          )}

          {notices.map((notice) => (
            <article className="card" key={notice.id}>
              <span className="badge">{notice.course}</span>
              <h3>{notice.title}</h3>
              <p className="meta">
                {notice.author} · {new Date(notice.created_at).toLocaleString()}
              </p>
              <p className="body">{notice.body}</p>
            </article>
          ))}
        </section>
      </main>

      {info && (
        <footer>
          Served by <strong>{info.server}</strong> · version {info.version}
        </footer>
      )}
    </>
  );
}
