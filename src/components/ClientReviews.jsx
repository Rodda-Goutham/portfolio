import { useEffect, useState } from 'react';

const emptyForm = { clientName: '', business: '', rating: 0, statement: '', image: null, publicationConsent: false };

const getRequestError = (response, result, fallback) => {
  if (response.status >= 500) {
    if (!import.meta.env.DEV) return 'Reviews are temporarily unavailable. Please try again later.';
    return result.error || 'The review service is not connected. Check the Supabase settings in .env (see README.md).';
  }
  return result.error || fallback;
};

const readImage = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result);
  reader.onerror = () => reject(new Error('Could not read that photo. Please choose it again.'));
  reader.readAsDataURL(file);
});

const ClientReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [photoPreview, setPhotoPreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submissionMessage, setSubmissionMessage] = useState('');
  const [submissionError, setSubmissionError] = useState('');

  const loadReviews = async (signal) => {
    setLoading(true);
    setReviewsError('');
    try {
      const response = await fetch('/api/reviews', { signal });
      const result = await response.json();
      if (!response.ok) throw new Error(getRequestError(response, result, 'Reviews could not be loaded.'));
      setReviews(result.reviews);
    } catch (error) {
      if (error.name !== 'AbortError') setReviewsError(error.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/reviews', { signal: controller.signal })
      .then(async (response) => ({ response, result: await response.json() }))
      .then(({ response, result }) => {
        if (!response.ok) throw new Error(getRequestError(response, result, 'Reviews could not be loaded.'));
        setReviews(result.reviews);
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setReviewsError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const handlePhotoChange = async (event) => {
    const image = event.target.files?.[0] || null;
    setSubmissionError('');
    setSubmissionMessage('');
    if (!image) {
      setForm((current) => ({ ...current, image: null }));
      setPhotoPreview('');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type) || image.size > 2 * 1024 * 1024) {
      event.target.value = '';
      setForm((current) => ({ ...current, image: null }));
      setPhotoPreview('');
      setSubmissionError('Choose a JPG, PNG, or WebP photo smaller than 2 MB.');
      return;
    }
    setForm((current) => ({ ...current, image }));
    setPhotoPreview(await readImage(image));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmissionError('');
    setSubmissionMessage('');
    if (!form.rating) {
      setSubmissionError('Please choose a star rating.');
      return;
    }
    if (!form.image) {
      setSubmissionError('Please add a photo so your review can be shown with your picture.');
      return;
    }

    setSubmitting(true);
    try {
      const imageData = await readImage(form.image);
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          clientName: form.clientName,
          business: form.business,
          rating: form.rating,
          statement: form.statement,
          imageMime: form.image.type,
          imageData,
          publicationConsent: form.publicationConsent,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(getRequestError(response, result, 'Your review could not be sent. Please try again.'));
      setForm(emptyForm);
      setPhotoPreview('');
      event.target.reset();
      setSubmissionMessage('Thanks for sharing your feedback. Your review will appear here after it has been approved.');
    } catch (error) {
      setSubmissionError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass = 'w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm text-white placeholder:text-white/65 focus:border-red-500 focus:outline-none';

  return (
    <section
      id="reviews"
      className="relative overflow-hidden bg-[#050505] px-6 py-24 text-white md:px-12 md:py-32"
    >
      <div className="pointer-events-none absolute -right-24 top-0 h-80 w-80 rounded-full bg-red-600/10 blur-[120px]" />
      <div className="relative mx-auto max-w-7xl">
        <p className="text-xs font-mono uppercase tracking-[0.25em] text-red-400">Kind words</p>
        <h2 className="mt-4 text-4xl font-black tracking-tight md:text-6xl">Client Reviews</h2>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80">
          Read what clients have to say, or share your experience working with me.
        </p>

        {loading ? (
          <p className="mt-10 text-sm text-white/80" role="status">Loading reviews…</p>
        ) : reviewsError ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-6" role="status">
            <p className="text-sm text-white/85">{reviewsError}</p>
            <button type="button" onClick={() => loadReviews()} className="mt-4 text-sm font-semibold text-red-300 hover:text-white">Try again</button>
          </div>
        ) : reviews.length > 0 ? (
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review) => (
              <article key={review.id} className="rounded-3xl border border-white/10 bg-[#141414]/90 p-7 md:p-8">
                <img src={review.image} alt={`${review.clientName}`} className="h-16 w-16 rounded-full border border-white/15 object-cover" />
                <div className="mt-5 flex gap-1 text-amber-300" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, index) => (
                    <span key={index} aria-hidden="true">{index < review.rating ? '★' : '☆'}</span>
                  ))}
                </div>
                <blockquote className="mt-5 text-base leading-relaxed text-white/80">“{review.statement}”</blockquote>
                <p className="mt-6 font-semibold text-white">{review.clientName}</p>
                {review.business && <p className="mt-1 text-sm text-white/75">{review.business}</p>}
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-10 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-6 text-sm text-white/80">
            No reviews have been approved yet. If we’ve worked together, you can leave a review below.
          </p>
        )}

        <div className="mt-16 grid gap-10 border-t border-white/10 pt-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-red-400">Your experience</p>
            <h3 className="mt-3 text-2xl font-bold">Leave a review</h3>
            <p className="mt-3 text-sm leading-relaxed text-white/80">Your review and photo will only be shown after approval.</p>
          </div>

          <form onSubmit={handleSubmit} className="grid gap-5 lg:col-span-8" aria-label="Leave a client review">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2 text-sm text-white/85">
                Your name
                <input className={fieldClass} value={form.clientName} onChange={(event) => setForm({ ...form, clientName: event.target.value })} maxLength={80} autoComplete="name" required />
              </label>
              <label className="grid gap-2 text-sm text-white/85">
                Business name <span className="text-white/65">(optional)</span>
                <input className={fieldClass} value={form.business} onChange={(event) => setForm({ ...form, business: event.target.value })} maxLength={100} autoComplete="organization" />
              </label>
            </div>

            <fieldset>
              <legend className="mb-2 text-sm text-white/85">Your rating</legend>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <label key={rating} className="cursor-pointer">
                    <input
                      className="peer sr-only"
                      type="radio"
                      name="review-rating"
                      value={rating}
                      checked={form.rating === rating}
                      onChange={() => setForm({ ...form, rating })}
                      aria-label={`${rating} ${rating === 1 ? 'star' : 'stars'}`}
                    />
                    <span className={`text-3xl transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-red-400 ${rating <= form.rating ? 'text-amber-300' : 'text-white/25'} hover:text-amber-200`} aria-hidden="true">★</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="grid gap-2 text-sm text-white/85">
              Your review
              <textarea className={`${fieldClass} min-h-32 resize-y`} value={form.statement} onChange={(event) => setForm({ ...form, statement: event.target.value })} minLength={10} maxLength={1200} placeholder="How was it working together?" required />
            </label>

            <label className="grid gap-3 text-sm text-white/85">
              Your photo <span className="text-white/65">(JPG, PNG, or WebP; up to 2 MB)</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} className="block w-full text-sm text-white/80 file:mr-4 file:rounded-lg file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-white/20" required />
              {photoPreview && <img src={photoPreview} alt="Preview of your review photo" className="h-20 w-20 rounded-full object-cover" />}
            </label>

            <label className="flex items-start gap-3 text-sm leading-relaxed text-white/85">
              <input type="checkbox" checked={form.publicationConsent} onChange={(event) => setForm({ ...form, publicationConsent: event.target.checked })} className="mt-1 accent-red-500" required />
              <span>I agree that my name, photo, rating, and review may be shown on this website if approved.</span>
            </label>

            {submissionError && <p className="text-sm text-red-300" role="alert">{submissionError}</p>}
            {submissionMessage && <p className="text-sm text-emerald-300" role="status">{submissionMessage}</p>}

            <button type="submit" disabled={submitting} className="w-fit rounded-xl bg-red-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-red-500 disabled:cursor-wait disabled:opacity-60">
              {submitting ? 'Submitting review…' : 'Submit Review'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};

export default ClientReviews;
