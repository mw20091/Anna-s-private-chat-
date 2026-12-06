# Supabase setup (authentication not enabled yet)

The repository now includes a starter database schema and public Storage bucket configuration. I cannot connect a real Supabase project until you provide its **Project URL** and **publishable/anon key** (Dashboard → Project Settings → API). Never share or add the `service_role` key; it must not be used in browser code.

## Set up the project

1. Create a Supabase project.
2. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy `supabase/config.example.js` to `supabase/config.js` and fill in the project URL and publishable/anon key.
4. Add this script before `app.js` in `index.html`:

   ```html
   <script src="supabase/config.js"></script>
   ```

## Current security behavior

The SQL enables **public read-only gallery access**. The `anna-gallery` bucket is public for viewing; anonymous uploads, edits, and deletes are intentionally not allowed. The current page code still uses browser-local storage, so this setup does not yet switch the gallery or uploader over to Supabase. A follow-up code change is needed after the project credentials are available.

Without authentication, any visitor could use an exposed public write policy to upload arbitrary files, alter or delete gallery entries, and create unexpected storage costs. So this starter does not enable public writes. Once ready, enable Supabase Auth and add policies that allow only your authenticated admin to upload/edit/delete. For a temporary private admin login, Supabase Auth can be enabled without making the gallery private.

## File constraints in the starter schema

The bucket allows image/jpeg, image/png, image/webp, image/gif, image/avif, video/mp4, video/webm, and video/quicktime, up to 8 MB per file. Adjust the SQL bucket limits if needed.
