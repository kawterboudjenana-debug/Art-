# Kawthar Anfal · portfolio website

A portfolio site for muralist Kawthar Anfal (Zellige design: terracotta, deep teal, tile borders, arched gates) with an admin panel at `/admin/` where she can change everything: page texts, photos, murals, process steps, contact details, social links, and read commission enquiries.

- **Hosting:** Netlify (plain static files, no framework)
- **Database, login and photo storage:** Supabase

Until Supabase is connected the site runs in **demo mode**: it shows sample content, and the admin accepts any login and saves changes only in that browser. That's handy for showing Kawthar the site before going live.

## Go live in 4 steps

### 1. Create the Supabase project
1. Go to [supabase.com](https://supabase.com) → **New project**. Pick a region close to her visitors.
2. Open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql), click **Run**. This creates the tables, the security rules and a public `media` bucket for photos, plus sample murals she can edit or delete.
3. **Authentication → Sign In / Providers**: keep *Email* on, and turn **off** “Allow new users to sign up” so nobody else can create an account.

### 2. Create Kawthar's login
1. **Authentication → Users → Add user → Create new user**: her email and a temporary password, tick *Auto Confirm User*.
2. Make that account an admin. In the SQL Editor run (with her email):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'kawthar@example.com';
   ```
   Only accounts in `admins` can edit anything. Run it again for a second editor (for example you).

### 3. Deploy to Netlify
1. Push this folder to a GitHub repo, then in Netlify: **Add new site → Import an existing project** and pick the repo. The build settings come from `netlify.toml`, so leave them as they are.
2. **Site configuration → Environment variables**, add:
   - `SUPABASE_URL`: from Supabase **Project Settings → API** (looks like `https://abcd.supabase.co`)
   - `SUPABASE_ANON_KEY`: the *anon / public* key on the same page (never the `service_role` key)
3. **Deploys → Trigger deploy**. The build writes these into `js/config.js`.

### 4. Point password-reset emails at the site
In Supabase **Authentication → URL Configuration**, set **Site URL** to the Netlify address (or her domain), and add `https://YOUR-DOMAIN/admin/` under **Redirect URLs**. Then “Forgot password?” on the admin login works.

Optional: add her own domain in Netlify **Domain management**.

## How Kawthar uses the admin
Go to `https://YOUR-DOMAIN/admin/` and sign in.

| Tab | What she can change |
|---|---|
| Murals | Add, edit, delete, reorder murals; upload several photos per mural (first is the cover); ★ to show on the homepage; hide without deleting; titles of the murals section and the “All murals” page |
| Homepage top | Headline, intro, buttons, the three arched pictures |
| About | Story, portrait, the numbers (murals / cities / years…) |
| Process | Section title and the steps (add, remove, reorder) |
| Commissions | Form texts, thank-you message, email and phone |
| Footer & SEO | Name, social links, copyright, Google title and description |
| Enquiries | Messages from the form: reply by email, mark read, archive, delete |

Tips shown in the admin: put `*stars*` around a word in a title to colour it terracotta; leave an empty line between paragraphs. Photos are resized in the browser before upload, so phone photos are fine. Anything without a photo shows illustrated placeholder art.

## Working on the code
```
index.html, murals.html   page shells (content is rendered by js/site.js)
css/site.css              the Zellige design, responsive
js/site.js                public site rendering, lightbox, enquiry form
js/db.js                  all data access (Supabase, or localStorage in demo mode)
js/defaults.js            starting texts; anything missing in the database falls back to these
js/scene.js               placeholder mural illustrations
js/vendor/supabase.js     bundled Supabase client (rebuild with `npm run build:vendor`)
admin/                    the admin panel
supabase/schema.sql       tables, security rules, storage bucket
scripts/build-config.js   Netlify build step that writes js/config.js
```
Run locally with `npm run dev` (or any static server) and open http://localhost:5173. To use a real database locally, put the URL and anon key into `js/config.js` (don't commit them; they're public keys, but keeping config in Netlify is tidier).

## Security notes
- Row Level Security is on for every table: visitors can read published content and send enquiries, never read enquiries or change anything. Only users listed in `admins` can edit or upload.
- The anon key in the browser is expected; the security rules above are what protect the data.
- The enquiry form has a hidden honeypot field and length limits against spam. For heavier spam, add Netlify's or Cloudflare's captcha later.
