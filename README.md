# Anna’s Fan Page

Static fan page with a public Supabase gallery and an admin sign-in flow for publishing images/videos.

## Local preview

Serve the repository directory (don't open the file URL directly):

```bash
python3 -m http.server 8080
```

## Supabase setup

1. In Supabase Dashboard → **Authentication → Users → Add user**, create the admin with a strong password. Keep public signups disabled.
2. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy the admin's **UID** from Authentication → Users and run this as a separate SQL query, replacing the placeholder:

   ```sql
   insert into public.gallery_admins (user_id)
   values ('YOUR-AUTH-USER-UUID')
   on conflict do nothing;
   ```

4. Deploy the site. Open the hidden dashboard by tapping the welcome heading ten times, then sign in with the admin email/password and upload.

The gallery and uploaded bucket files are public-read. Only a signed-in UID present in `gallery_admins` can upload gallery objects and insert/edit/delete metadata. Uploaded files are put under that user's UID folder. Do not put a Supabase `service_role` secret in frontend code. The site's publishable key is intended for browser use; RLS policies enforce writes.

The uploader allows images/video up to 8 MB. If you have already run an older schema version, run the current `supabase/schema.sql` again to add the auth allowlist and write policies.
