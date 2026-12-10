# Portfolio site

React and Vite website for Goutham's small-business website services. The client review form stores reviews in Supabase, and Vercel Functions serve the review API. New reviews stay private until approval.

## Review storage setup

1. Create a Supabase project on a plan that fits your expected use.
2. Run both SQL files in `supabase/migrations/` in the Supabase SQL Editor: the client reviews migration and the portfolio projects migration.
3. Copy the **Project URL** (an HTTPS URL such as `https://your-project-ref.supabase.co`) and the server-only `service_role` key from the Supabase project settings. `SUPABASE_URL` is the Project URL; do not use the Postgres connection string or database password.
4. Set these Vercel environment variables for Production and Preview:

   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `REVIEW_ADMIN_TOKEN` (use a long, unique secret)

Never prefix the Supabase service key with `VITE_`, put it in browser code, or commit it. The review photo bucket is private; the API only returns temporary photo links for approved reviews and the protected approval page.

Open `/admin/reviews`, enter `REVIEW_ADMIN_TOKEN`, then approve or decline pending submissions. Approved reviews appear on the public page. Declined review photos are deleted.

Open `/admin/projects` with the same token to add, edit, hide, or delete project entries. Project names, website type, description, optional highlights, public website links, and optional public screenshot links are stored in Supabase. Published entries appear in the Projects section; hidden entries remain in the admin list.

## Run locally

Use Node.js 22.12 or later. Copy `.env.example` to `.env`, fill in the Project URL, `service_role` key, and admin token, then install dependencies and run:

```sh
npm install
npm run dev
```

The Vite site proxies `/api` requests to the local API service, which uses the same Supabase database and private photo bucket as the Vercel Functions.

The contact form currently uses the example WhatsApp number `919876543210`. Replace it in `src/components/Contact.jsx` or set `VITE_WHATSAPP_NUMBER` in `.env` locally and in Vercel. Use country code and digits only. This number is public in the website. Submitting the contact form opens WhatsApp with a prefilled enquiry; the visitor must press Send in WhatsApp to deliver it.

## Deploy to Vercel

Import the repository as a Vite project. The Vercel configuration builds `dist/`, routes the review API through the `api/` functions, and rewrites `/admin/reviews` to the single-page app.

Vercel Hobby includes Functions and Blob within usage limits, but Vercel Hobby is limited to personal or non-commercial use. This portfolio promotes paid website services, so confirm that the Hobby plan is appropriate before using it for that purpose. Supabase Free projects can also pause after seven days with too little activity; restore a paused project in Supabase or use a plan that does not pause it.

## Review API

- `GET /api/reviews` returns approved reviews only.
- `POST /api/reviews` validates and stores a review as pending.
- `GET /api/projects` returns published portfolio projects.
- `GET /api/admin/reviews` lists pending reviews and requires `Authorization: Bearer <REVIEW_ADMIN_TOKEN>`.
- `POST /api/admin/reviews/:id/:action` approves or declines a pending review.
- `/api/admin/projects` supports authenticated project listing and creation; `/api/admin/projects/:id` supports authenticated editing and deletion.

Reviewers provide their name, a 1-to-5-star rating, a 10-to-1,200-character review, and a JPG, PNG, or WebP photo no larger than 2 MB. They must agree to public display if the review is approved.

## Commands

- `npm run dev` starts Vite and the local review API.
- `npm run api` starts only the local review API.
- `npm run build` creates the production website in `dist/`.
- `npm run lint` checks the source files.
