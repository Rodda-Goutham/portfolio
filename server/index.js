import { createServer } from 'node:http';
import { loadEnvFile } from 'node:process';
import { existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  getApprovedReviews,
  getPendingReviews,
  isReviewAdmin,
  moderateReview,
  reviewErrorStatus,
  submitReview,
} from '../lib/review-store.js';
import {
  deleteProject,
  getAllProjects,
  getPublishedProjects,
  projectErrorStatus,
  saveProject,
} from '../lib/project-store.js';

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)));
if (existsSync(join(rootDir, '.env'))) loadEnvFile(join(rootDir, '.env'));
const port = Number(process.env.API_PORT || 3001);
const maxRequestBytes = 3 * 1024 * 1024;

function sendJson(response, status, body) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  response.end(JSON.stringify(body));
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxRequestBytes) throw Object.assign(new Error('Request is too large.'), { status: 413 });
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('Please send valid form information.'), { status: 400 });
  }
}

const server = createServer(async (request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  try {
    if (request.method === 'GET' && path === '/api/reviews') {
      return sendJson(response, 200, { reviews: await getApprovedReviews() });
    }
    if (request.method === 'GET' && path === '/api/projects') {
      return sendJson(response, 200, { projects: await getPublishedProjects() });
    }
    if (request.method === 'POST' && path === '/api/reviews') {
      return sendJson(response, 201, await submitReview(await readJson(request)));
    }
    if (path.startsWith('/api/admin/')) {
      if (!isReviewAdmin(request)) {
        return sendJson(response, process.env.REVIEW_ADMIN_TOKEN ? 401 : 503, { error: 'Review approval is not available.' });
      }
      if (request.method === 'GET' && path === '/api/admin/reviews') {
        return sendJson(response, 200, { reviews: await getPendingReviews() });
      }
      if (request.method === 'GET' && path === '/api/admin/projects') {
        return sendJson(response, 200, { projects: await getAllProjects() });
      }
      if (request.method === 'POST' && path === '/api/admin/projects') {
        return sendJson(response, 201, await saveProject(await readJson(request)));
      }
      const match = path.match(/^\/api\/admin\/reviews\/([0-9a-f-]{36})\/(approve|reject)$/i);
      if (request.method === 'POST' && match) {
        return sendJson(response, 200, await moderateReview(match[1], match[2]));
      }
      const projectMatch = path.match(/^\/api\/admin\/projects\/([0-9a-f-]{36})$/i);
      if (request.method === 'PATCH' && projectMatch) {
        return sendJson(response, 200, await saveProject(await readJson(request), projectMatch[1]));
      }
      if (request.method === 'DELETE' && projectMatch) {
        return sendJson(response, 200, await deleteProject(projectMatch[1]));
      }
      return sendJson(response, 404, { error: 'Review management page not found.' });
    }
    return sendJson(response, 404, { error: 'Page not found.' });
  } catch (error) {
    const status = error.status || reviewErrorStatus(error) || projectErrorStatus(error);
    const projectSetupError = status === 503 && path.startsWith('/api/admin/projects');
    return sendJson(response, status, { error: projectSetupError ? error.message : status >= 500 ? 'Something went wrong. Please try again.' : error.message });
  }
});

server.listen(port, () => console.log(`Review API listening on port ${port}`));
process.on('SIGINT', () => server.close(() => process.exit(0)));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
