import { useState } from 'react';

const ReviewAdmin = () => {
  const [token, setToken] = useState('');
  const [reviews, setReviews] = useState([]);
  const [message, setMessage] = useState('Enter the review approval key to view pending submissions.');
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadReviews = async (key = token) => {
    setError('');
    setMessage('Loading reviews…');
    try {
      const response = await fetch('/api/admin/reviews', { headers: { authorization: `Bearer ${key}` } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not load reviews.');
      setReviews(result.reviews);
      setMessage(result.reviews.length ? '' : 'There are no reviews waiting for approval.');
    } catch (requestError) {
      setReviews([]);
      setMessage('');
      setError(requestError.message);
    }
  };

  const updateReview = async (id, action) => {
    setBusyId(id);
    setError('');
    try {
      const response = await fetch(`/api/admin/reviews/${id}/${action}`, {
        method: 'POST',
        headers: { authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not update this review.');
      setReviews((current) => current.filter((review) => review.id !== id));
      setMessage(action === 'approve' ? 'Review approved.' : 'Review declined.');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#050505] px-6 py-12 text-white md:px-12">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-mono uppercase tracking-[0.2em] text-red-400">Private page</p>
        <h1 className="mt-3 text-3xl font-black md:text-5xl">Review approval</h1>
        <p className="mt-4 text-sm text-white/80">Approve a review to show it on the public website, or decline it to keep it hidden.</p>

        <form onSubmit={(event) => { event.preventDefault(); loadReviews(); }} className="mt-8 flex flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="approval-key">Review approval key</label>
          <input id="approval-key" type="password" autoComplete="current-password" value={token} onChange={(event) => setToken(event.target.value)} placeholder="Review approval key" className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-white/65 focus:border-red-500 focus:outline-none" required />
          <button type="submit" className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold hover:bg-red-500">View pending reviews</button>
        </form>

        {error && <p role="alert" className="mt-5 text-sm text-red-300">{error}</p>}
        {message && <p role="status" className="mt-5 text-sm text-white/80">{message}</p>}

        <div className="mt-8 grid gap-5">
          {reviews.map((review) => (
            <article key={review.id} className="rounded-2xl border border-white/10 bg-white/4 p-6">
              <div className="flex flex-wrap items-center gap-4">
                <img src={review.image} alt={review.clientName} className="h-16 w-16 rounded-full object-cover" />
                <div>
                  <p className="font-semibold">{review.clientName}{review.business ? ` · ${review.business}` : ''}</p>
                  <p className="mt-1 text-amber-300" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</p>
                </div>
              </div>
              <blockquote className="mt-5 text-sm leading-relaxed text-white/75">“{review.statement}”</blockquote>
              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" disabled={busyId === review.id} onClick={() => updateReview(review.id, 'approve')} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold hover:bg-emerald-600 disabled:opacity-50">Approve</button>
                <button type="button" disabled={busyId === review.id} onClick={() => updateReview(review.id, 'reject')} className="rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold text-white/70 hover:bg-white/10 disabled:opacity-50">Decline</button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
};

export default ReviewAdmin;
