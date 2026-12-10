import { useState } from 'react';

const emptyForm = {
  title: '',
  category: '',
  description: '',
  highlights: '',
  websiteUrl: '',
  imageUrl: '',
  isPublished: true,
};

const ProjectAdmin = () => {
  const [token, setToken] = useState('');
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('Enter the review approval key to manage published projects.');

  const loadProjects = async (key = token) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/projects', { headers: { authorization: `Bearer ${key}` } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not load projects.');
      setProjects(result.projects);
      setAuthorized(true);
      setMessage(result.projects.length ? '' : 'No projects added yet. Add your first website below.');
    } catch (requestError) {
      setAuthorized(false);
      setProjects([]);
      setMessage('');
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  const startEditing = (project) => {
    setEditingId(project.id);
    setForm({
      title: project.title,
      category: project.category,
      description: project.description,
      highlights: project.highlights.join(', '),
      websiteUrl: project.websiteUrl,
      imageUrl: project.imageUrl,
      isPublished: project.isPublished,
    });
    setMessage('Editing project. Save your changes to update the public portfolio.');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setEditingId('');
    setForm(emptyForm);
    setMessage('Project form cleared.');
  };

  const saveProject = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        highlights: form.highlights.split(',').map((value) => value.trim()).filter(Boolean),
      };
      const response = await fetch(editingId ? `/api/admin/projects/${editingId}` : '/api/admin/projects', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save this project.');
      const successMessage = editingId ? 'Project updated.' : 'Project added.';
      setForm(emptyForm);
      setEditingId('');
      await loadProjects(token);
      setMessage(successMessage);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const removeProject = async (project) => {
    if (!window.confirm(`Delete “${project.title}” from the portfolio?`)) return;
    setBusyId(project.id);
    setError('');
    try {
      const response = await fetch(`/api/admin/projects/${project.id}`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not delete this project.');
      if (editingId === project.id) {
        setEditingId('');
        setForm(emptyForm);
      }
      await loadProjects(token);
      setMessage('Project deleted.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId('');
    }
  };

  const inputClass = 'w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm text-white placeholder:text-white/45 focus:border-red-500 focus:outline-none';

  return (
    <main className="min-h-screen bg-[#050505] px-6 py-12 text-white md:px-12">
      <div className="mx-auto max-w-5xl">
        <a href="/" className="text-sm font-semibold text-red-300 hover:text-white">← Back to portfolio</a>
        <p className="mt-10 text-xs font-mono uppercase tracking-[0.2em] text-red-400">Private page</p>
        <h1 className="mt-3 text-3xl font-black md:text-5xl">Project manager</h1>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-white/75">
          Add websites you have completed. Published entries appear in the portfolio Projects section.
        </p>

        <form onSubmit={(event) => { event.preventDefault(); loadProjects(); }} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="project-admin-key">Review approval key</label>
          <input
            id="project-admin-key"
            type="password"
            autoComplete="current-password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="Review approval key"
            className={`${inputClass} min-w-0 flex-1`}
            required
          />
          <button type="submit" disabled={loading} className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold hover:bg-red-500 disabled:opacity-50">
            {loading ? 'Loading…' : 'Open project manager'}
          </button>
        </form>

        {error && <p role="alert" className="mt-5 text-sm text-red-300">{error}</p>}
        {message && <p role="status" className="mt-5 text-sm text-white/75">{message}</p>}

        {authorized && (
          <div className="mt-10 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <form onSubmit={saveProject} className="grid content-start gap-5 rounded-2xl border border-white/10 bg-white/[0.04] p-6 md:p-8">
              <h2 className="text-xl font-bold">{editingId ? 'Edit project' : 'Add a project'}</h2>
              <label className="grid gap-2 text-sm text-white/85">
                Project or business name
                <input name="title" value={form.title} onChange={updateField} className={inputClass} maxLength={100} required />
              </label>
              <label className="grid gap-2 text-sm text-white/85">
                Website type
                <input name="category" value={form.category} onChange={updateField} className={inputClass} placeholder="Restaurant, marketplace, dental clinic…" maxLength={80} required />
              </label>
              <label className="grid gap-2 text-sm text-white/85">
                What the website helps the business do
                <textarea name="description" value={form.description} onChange={updateField} className={`${inputClass} min-h-28 resize-y`} minLength={10} maxLength={1200} required />
              </label>
              <label className="grid gap-2 text-sm text-white/85">
                Website highlights <span className="text-white/65">(comma-separated, up to 8)</span>
                <input name="highlights" value={form.highlights} onChange={updateField} className={inputClass} placeholder="Online menu, table bookings, contact details" />
              </label>
              <label className="grid gap-2 text-sm text-white/85">
                Live website link <span className="text-white/65">(optional)</span>
                <input name="websiteUrl" type="url" value={form.websiteUrl} onChange={updateField} className={inputClass} placeholder="https://example.com" />
              </label>
              <label className="grid gap-2 text-sm text-white/85">
                Screenshot image link <span className="text-white/65">(optional, public HTTPS image)</span>
                <input name="imageUrl" type="url" value={form.imageUrl} onChange={updateField} className={inputClass} placeholder="https://example.com/website-preview.jpg" />
              </label>
              <label className="flex items-center gap-3 text-sm text-white/85">
                <input name="isPublished" type="checkbox" checked={form.isPublished} onChange={updateField} className="accent-red-500" />
                Show this project in the public portfolio
              </label>
              <div className="flex flex-wrap gap-3 pt-2">
                <button type="submit" disabled={saving} className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold hover:bg-red-500 disabled:opacity-50">
                  {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add project'}
                </button>
                {editingId && <button type="button" onClick={resetForm} className="rounded-xl border border-white/20 px-5 py-3 text-sm font-semibold hover:bg-white/10">Cancel edit</button>}
              </div>
            </form>

            <section aria-labelledby="managed-projects-title" className="grid content-start gap-4">
              <h2 id="managed-projects-title" className="text-xl font-bold">Your projects ({projects.length})</h2>
              {projects.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/15 p-5 text-sm text-white/75">No projects added yet.</p>
              ) : projects.map((project) => (
                <article key={project.id} className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold">{project.title}</p>
                      <p className="mt-1 text-sm text-white/75">{project.category} · {project.isPublished ? 'Published' : 'Hidden'}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => startEditing(project)} className="rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold hover:bg-white/10">Edit</button>
                      <button type="button" disabled={busyId === project.id} onClick={() => removeProject(project)} className="rounded-lg border border-red-500/40 px-3 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/10 disabled:opacity-50">{busyId === project.id ? 'Deleting…' : 'Delete'}</button>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-white/80">{project.description}</p>
                </article>
              ))}
            </section>
          </div>
        )}
      </div>
    </main>
  );
};

export default ProjectAdmin;
