import { getAllProjects, projectErrorStatus, saveProject } from '../../lib/project-store.js';
import { isReviewAdmin } from '../../lib/review-store.js';

export default async function handler(request, response) {
  response.setHeader('cache-control', 'no-store');
  if (!['GET', 'POST'].includes(request.method)) {
    response.setHeader('allow', 'GET, POST');
    return response.status(405).json({ error: 'Method not allowed.' });
  }
  if (!isReviewAdmin(request)) {
    return response.status(process.env.REVIEW_ADMIN_TOKEN ? 401 : 503).json({ error: 'Project management is not available.' });
  }
  try {
    if (request.method === 'GET') {
      return response.status(200).json({ projects: await getAllProjects() });
    }
    return response.status(201).json(await saveProject(request.body));
  } catch (error) {
    const status = projectErrorStatus(error);
    return response.status(status).json({ error: status === 503 ? error.message : status >= 500 ? 'Project storage is temporarily unavailable.' : error.message });
  }
}
