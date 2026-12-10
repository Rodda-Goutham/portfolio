import { timingSafeEqual } from 'node:crypto';

const bucket = 'client-reviews';
const maxImageBytes = 2 * 1024 * 1024;
const allowedImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

class ReviewError extends Error {
  constructor(message, status = 500) {
    super(message);
    this.status = status;
  }
}

function getConfig() {
  const configuredUrl = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!configuredUrl || !serviceKey) {
    throw new ReviewError('Review storage is not configured yet.', 503);
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(configuredUrl);
  } catch {
    throw new ReviewError('Set SUPABASE_URL to the HTTPS Project URL from Supabase settings, not a database connection string.', 503);
  }
  if (parsedUrl.protocol !== 'https:' || parsedUrl.username || parsedUrl.password || parsedUrl.pathname !== '/' || parsedUrl.search || parsedUrl.hash) {
    throw new ReviewError('Set SUPABASE_URL to the HTTPS Project URL from Supabase settings, not a database connection string.', 503);
  }

  const supabaseUrl = configuredUrl.replace(/\/$/, '');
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
        ...(options.body && !(options.body instanceof Buffer) ? { 'content-type': 'application/json' } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new ReviewError('Could not connect to review storage. Check the Supabase Project URL and service key.', 502);
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (result.code === 'PGRST205' && String(result.message).includes('client_reviews')) {
      throw new ReviewError('The review table is missing. Run supabase/migrations/20261209000000_client_reviews.sql in the Supabase project used by SUPABASE_URL.', 503);
    }
    throw new ReviewError(result.message || result.error || 'Review storage could not complete the request.', 502);
  }
  return result;
}

function validateReview(input) {
  if (!input || typeof input !== 'object') throw new ReviewError('Please complete the review form.', 400);
  const clientName = typeof input.clientName === 'string' ? input.clientName.trim() : '';
  const business = typeof input.business === 'string' ? input.business.trim() : '';
  const statement = typeof input.statement === 'string' ? input.statement.trim() : '';
  const rating = Number(input.rating);
  if (input.publicationConsent !== true) throw new ReviewError('Please agree before sending your review for approval.', 400);
  if (clientName.length < 2 || clientName.length > 80) throw new ReviewError('Please enter your name (2 to 80 characters).', 400);
  if (business.length > 100) throw new ReviewError('Please keep the business name under 100 characters.', 400);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ReviewError('Please choose a rating from 1 to 5 stars.', 400);
  if (statement.length < 10 || statement.length > 1200) throw new ReviewError('Please write a review between 10 and 1,200 characters.', 400);
  if (typeof input.imageData !== 'string' || !allowedImageTypes.has(input.imageMime)) {
    throw new ReviewError('Please add a JPG, PNG, or WebP photo.', 400);
  }
  const encoded = input.imageData.replace(/^data:image\/(?:jpeg|png|webp);base64,/, '');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) throw new ReviewError('The photo could not be read. Please choose it again.', 400);
  const image = Buffer.from(encoded, 'base64');
  if (!image.length || image.length > maxImageBytes) throw new ReviewError('Please choose a photo smaller than 2 MB.', 400);
  const validPng = input.imageMime === 'image/png' && image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const validJpeg = input.imageMime === 'image/jpeg' && image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff;
  const validWebp = input.imageMime === 'image/webp' && image.toString('ascii', 0, 4) === 'RIFF' && image.toString('ascii', 8, 12) === 'WEBP';
  if (!validPng && !validJpeg && !validWebp) throw new ReviewError('That photo does not match its file type.', 400);
  return { clientName, business, statement, rating, imageMime: input.imageMime, image };
}

async function uploadImage(path, imageMime, image) {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  await supabaseRequest(`/storage/v1/object/${bucket}/${encodedPath}`, {
    method: 'POST',
    body: image,
    headers: { 'content-type': imageMime, 'x-upsert': 'false' },
  });
}

async function deleteImage(path) {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  await supabaseRequest(`/storage/v1/object/${bucket}/${encodedPath}`, { method: 'DELETE' });
}

async function signedImageUrl(path) {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  const result = await supabaseRequest(`/storage/v1/object/sign/${bucket}/${encodedPath}`, {
    method: 'POST',
    body: JSON.stringify({ expiresIn: 86400 }),
  });
  if (result.signedURL.startsWith('http')) return result.signedURL;
  const { supabaseUrl } = getConfig();
  return `${supabaseUrl}/storage/v1${result.signedURL.startsWith('/') ? '' : '/'}${result.signedURL}`;
}

async function reviewForResponse(row) {
  return {
    id: row.id,
    clientName: row.client_name,
    business: row.business,
    rating: row.rating,
    statement: row.statement,
    image: await signedImageUrl(row.image_path),
    createdAt: row.created_at,
  };
}

export async function getApprovedReviews() {
  const rows = await supabaseRequest('/rest/v1/client_reviews?select=id,client_name,business,rating,statement,image_path,created_at&status=eq.approved&order=approved_at.desc,created_at.desc');
  return Promise.all(rows.map(reviewForResponse));
}

export async function getPendingReviews() {
  const rows = await supabaseRequest('/rest/v1/client_reviews?select=id,client_name,business,rating,statement,image_path,created_at&status=eq.pending&publication_consent=eq.true&order=created_at.asc');
  return Promise.all(rows.map(reviewForResponse));
}

export async function submitReview(input) {
  const review = validateReview(input);
  const id = crypto.randomUUID();
  const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[review.imageMime];
  const imagePath = `${id}.${extension}`;
  await uploadImage(imagePath, review.imageMime, review.image);

  try {
    const rows = await supabaseRequest('/rest/v1/client_reviews?select=id', {
      method: 'POST',
      headers: { prefer: 'return=representation' },
      body: JSON.stringify({
        id,
        client_name: review.clientName,
        business: review.business,
        rating: review.rating,
        statement: review.statement,
        image_path: imagePath,
        publication_consent: true,
        status: 'pending',
      }),
    });
    return { id: rows[0].id, status: 'pending' };
  } catch (error) {
    await deleteImage(imagePath).catch(() => {});
    throw error;
  }
}

export async function moderateReview(id, action) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ReviewError('Pending review not found.', 404);
  if (!['approve', 'reject'].includes(action)) throw new ReviewError('Review action not found.', 404);

  const rows = await supabaseRequest(`/rest/v1/client_reviews?select=id,image_path&id=eq.${encodeURIComponent(id)}&status=eq.pending&publication_consent=eq.true`);
  if (!rows.length) throw new ReviewError('Pending review not found.', 404);

  if (action === 'approve') {
    await supabaseRequest(`/rest/v1/client_reviews?id=eq.${encodeURIComponent(id)}&status=eq.pending`, {
      method: 'PATCH',
      headers: { prefer: 'return=minimal' },
      body: JSON.stringify({ status: 'approved', approved_at: new Date().toISOString() }),
    });
    return { status: 'approved' };
  }

  await supabaseRequest(`/rest/v1/client_reviews?id=eq.${encodeURIComponent(id)}&status=eq.pending`, {
    method: 'PATCH',
    headers: { prefer: 'return=minimal' },
    body: JSON.stringify({ status: 'rejected' }),
  });
  await deleteImage(rows[0].image_path);
  return { status: 'rejected' };
}

export function isReviewAdmin(request) {
  const expected = process.env.REVIEW_ADMIN_TOKEN;
  if (!expected) return false;
  const supplied = request.headers.authorization?.replace(/^Bearer\s+/i, '') || '';
  const expectedBytes = Buffer.from(expected);
  const suppliedBytes = Buffer.from(supplied);
  return expectedBytes.length === suppliedBytes.length && timingSafeEqual(expectedBytes, suppliedBytes);
}

export function reviewErrorStatus(error) {
  return error instanceof ReviewError ? error.status : 500;
}
