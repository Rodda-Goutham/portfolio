import { getApprovedReviews, reviewErrorStatus, submitReview } from '../lib/review-store.js';

export default async function handler(request, response) {
  response.setHeader('cache-control', 'no-store');
  try {
    if (request.method === 'GET') {
      return response.status(200).json({ reviews: await getApprovedReviews() });
    }
    if (request.method === 'POST') {
      return response.status(201).json(await submitReview(request.body));
    }
    response.setHeader('allow', 'GET, POST');
    return response.status(405).json({ error: 'Method not allowed.' });
  } catch (error) {
    const status = reviewErrorStatus(error);
    return response.status(status).json({ error: status === 500 ? 'Something went wrong. Please try again.' : error.message });
  }
}
