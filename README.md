# Anna’s Fan Page

Static fan page with a public Supabase gallery, user registration, and UID-allowlisted admin publishing.

## Local preview

Serve the repository directory (don't open the file URL directly):

```bash
python3 -m http.server 8080
```

## Supabase setup

1. In Supabase Dashboard → **Authentication → Providers → Email**, enable email/password signups. Consider keeping email confirmation enabled.
2. In **Authentication → URL Configuration**, add your deployed site URL to the allowed redirect URLs (for example, `http://localhost:8080` for local testing).
3. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql).
4. Open your deployed site, tap the welcome heading ten times, choose **Sign up**, and create your account. Confirm the email if requested, then sign in.
5. Copy your account's UID shown in the dashboard and run this as a separate SQL query to grant only your account admin rights:

   ```sql
   insert into public.gallery_admins (user_id)
   values ('YOUR-AUTH-USER-UUID')
   on conflict do nothing;
   ```

6. Sign out and sign back in (or reload and sign in). The site checks the UID allowlist and shows the uploader only to an admin.

Anyone can create a regular user account if signups are enabled. **Signup never grants admin access.** Only a UID you manually add to `gallery_admins` can upload. The SQL RLS policies enforce this even if someone bypasses the website UI. Keep the Supabase publishable key in frontend code only; never put a `service_role` secret there.

The gallery and uploaded bucket files are public-read. The uploader allows listed image/video types up to 8 MB. If you already ran an older SQL schema, run the current `supabase/schema.sql` again to add/update policies.
