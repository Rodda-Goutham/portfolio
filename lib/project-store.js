class ProjectError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
  }
}

function getConfig() {
  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new ProjectError('Project storage is not configured yet.', 503);
  }
  return { supabaseUrl, serviceKey };
}

async function supabaseRequest(path, options = {}) {
  const { supabaseUrl, serviceKey } = getConfig();
  let response;
  try {
    response = await fetch(`${supabaseUrl}${path}`, {
      ...options,
      headers: {
        apikey: serviceKey,
        authorization: `Bearer ${serviceKey}`,
        ...(options.body ? { 'content-type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ProjectError('Could not connect to project storage. Check the Supabase Project URL and service key.', 502);
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (result.code === 'PGRST205' && String(result.message).includes('portfolio_projects')) {
      throw new ProjectError('The projects table is missing. Run supabase/migrations/20261210000000_portfolio_projects.sql in the Supabase project used by SUPABASE_URL.', 503);
    }
    throw new ProjectError(result.message || result.error || 'Project storage could not complete the request.', 502);
  }
  return result;
}

const selectFields = 'id,title,category,description,highlights,website_url,image_url,is_published,created_at,updated_at';

function toProject(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description,
    highlights: row.highlights || [],
    websiteUrl: row.website_url,
    imageUrl: row.image_url,
    isPublished: row.is_published,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function cleanUrl(value, label) {
  const input = typeof value === 'string' ? value.trim() : '';
  if (!input) return '';
  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    throw new ProjectError(`${label} must be a valid HTTPS link.`, 400);
  }
  if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) {
    throw new ProjectError(`${label} must be a valid HTTPS link.`, 400);
  }
  return parsed.toString();
}

function validateProject(input) {
  if (!input || typeof input !== 'object') throw new ProjectError('Please complete the project form.', 400);
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const category = typeof input.category === 'string' ? input.category.trim() : '';
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  const highlights = Array.isArray(input.highlights)
    ? [...new Set(input.highlights.filter((value) => typeof value === 'string').map((value) => value.trim()).filter(Boolean))]
    : [];
  if (title.length < 2 || title.length > 100) throw new ProjectError('Project name must be between 2 and 100 characters.', 400);
  if (category.length < 2 || category.length > 80) throw new ProjectError('Website type must be between 2 and 80 characters.', 400);
  if (description.length < 10 || description.length > 1200) throw new ProjectError('Description must be between 10 and 1,200 characters.', 400);
  if (highlights.length > 8 || highlights.some((value) => value.length > 60)) {
    throw new ProjectError('Add up to 8 highlights, each no longer than 60 characters.', 400);
  }
  return {
    title,
    category,
    description,
    highlights,
    website_url: cleanUrl(input.websiteUrl, 'Website link'),
    image_url: cleanUrl(input.imageUrl, 'Screenshot link'),
    is_published: input.isPublished !== false,
  };
}

export async function getPublishedProjects() {
  const rows = await supabaseRequest(`/rest/v1/portfolio_projects?select=${selectFields}&is_published=eq.true&order=updated_at.desc`);
  return rows.map(toProject);
}

export async function getAllProjects() {
  const rows = await supabaseRequest(`/rest/v1/portfolio_projects?select=${selectFields}&order=updated_at.desc`);
  return rows.map(toProject);
}

export async function saveProject(input, id) {
  const project = validateProject(input);
  if (id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ProjectError('Project not found.', 404);
    const rows = await supabaseRequest(`/rest/v1/portfolio_projects?id=eq.${encodeURIComponent(id)}&select=${selectFields}`, {
      method: 'PATCH',
      headers: { prefer: 'return=representation' },
      body: JSON.stringify({ ...project, updated_at: new Date().toISOString() }),
    });
    if (!rows.length) throw new ProjectError('Project not found.', 404);
    return toProject(rows[0]);
  }

  const rows = await supabaseRequest(`/rest/v1/portfolio_projects?select=${selectFields}`, {
    method: 'POST',
    headers: { prefer: 'return=representation' },
    body: JSON.stringify(project),
  });
  return toProject(rows[0]);
}

export async function deleteProject(id) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ProjectError('Project not found.', 404);
  const rows = await supabaseRequest(`/rest/v1/portfolio_projects?id=eq.${encodeURIComponent(id)}&select=id`, {
    method: 'DELETE',
    headers: { prefer: 'return=representation' },
  });
  if (!rows.length) throw new ProjectError('Project not found.', 404);
  return { id, deleted: true };
}

export function projectErrorStatus(error) {
  return error instanceof ProjectError ? error.status : 500;
}
