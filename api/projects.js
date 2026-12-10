import { getPublishedProjects, projectErrorStatus } from '../lib/project-store.js';

export default async function handler(request, response) {
  response.setHeader('cache-control', 'no-store');
  if (request.method !== 'GET') {
    response.setHeader('allow', 'GET');
    return response.status(405).json({ error: 'Method not allowed.' });
  }
  try {
    return response.status(200).json({ projects: await getPublishedProjects() });
  } catch (error) {
    const status = projectErrorStatus(error);
    return response.status(status).json({ error: status >= 500 ? 'Projects are temporarily unavailable.' : error.message });
  }
}
