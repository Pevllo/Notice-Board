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
    <main>
      <h1>Course Notice Board</h1>

      <form onSubmit={submit}>
        <h2>Post a notice</h2>
        <label>
          Course
          <input {...field('course')} maxLength={20} placeholder="CET 322" />
        </label>
        <label>
          Title
          <input {...field('title')} maxLength={120} />
        </label>
        <label>
          Message
          <textarea {...field('body')} maxLength={2000} rows={4} />
        </label>
        <label>
          Author
          <input {...field('author')} maxLength={60} />
        </label>
        <button type="submit">Post</button>
      </form>

      {error && <p className="error" role="alert">{error}</p>}

      <h2>Notices</h2>
      {notices.length === 0 && !error && <p>No notices yet.</p>}
      {notices.map((notice) => (
        <article key={notice.id}>
          <h3>{notice.title}</h3>
          <p className="meta">
            {notice.course} · {notice.author} · {new Date(notice.created_at).toLocaleString()}
          </p>
          <p className="body">{notice.body}</p>
        </article>
      ))}

      {info && (
        <footer>
          Served by <strong>{info.server}</strong> · version {info.version}
        </footer>
      )}
    </main>
  );
}
