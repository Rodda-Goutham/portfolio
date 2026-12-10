import { getPendingReviews, isReviewAdmin, reviewErrorStatus } from '../../lib/review-store.js';

export default async function handler(request, response) {
  response.setHeader('cache-control', 'no-store');
  if (request.method !== 'GET') {
    response.setHeader('allow', 'GET');
    return response.status(405).json({ error: 'Method not allowed.' });
  }
  if (!isReviewAdmin(request)) {
    return response.status(process.env.REVIEW_ADMIN_TOKEN ? 401 : 503).json({ error: 'Review approval is not available.' });
  }
  try {
    return response.status(200).json({ reviews: await getPendingReviews() });
  } catch (error) {
    const status = reviewErrorStatus(error);
    return response.status(status).json({ error: status === 500 ? 'Something went wrong. Please try again.' : error.message });
  }
}
