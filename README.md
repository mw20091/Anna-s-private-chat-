# Anna’s Fan Page

Static fan page with a public Supabase gallery, community account signup/sign-in, and UID-allowlisted admin publishing.

## Supabase setup

1. In Supabase Dashboard → **Authentication → Providers → Email**, enable email/password signup. Set email confirmation according to your preference.
2. In **Authentication → URL Configuration**, allow your deployed site URL (and `http://localhost:8080` for local preview if needed).
3. Run [`supabase/schema.sql`](supabase/schema.sql) in **SQL Editor** using the project database-owner/postgres role. It creates the gallery table, public-read bucket, admin UID allowlist, RPC check, and admin-only write policies. It is safe to re-run.
4. Deploy this repo, open the site’s **Account** link, create an account (verify the confirmation email if enabled), and sign in.
5. Copy the UID displayed after sign-in. In SQL Editor, run the following separately with your own UID:

   ```sql
   insert into public.gallery_admins (user_id)
   values ('YOUR-AUTH-USER-UUID')
   on conflict do nothing;
   ```

6. Sign out and sign in again. The site checks the UID allowlist and shows the uploader only to an admin.

Account signup never grants admin rights. Anyone can sign up as a regular user; only accounts explicitly inserted into `gallery_admins` can upload. Gallery viewing and uploaded media are public. The site does not currently implement paid subscriptions or payment processing.

If SQL Editor reports **“no role”**, this is a Supabase dashboard/database access issue, not a site UI or Vercel build issue. Confirm you have project-owner access and that SQL Editor is using the `postgres` role; if the role selector is missing or remains blank after re-login, contact Supabase Support. Do not put a service-role secret in frontend code.

The uploader accepts listed image/video types up to 8 MB. Run the current schema file again if you previously applied an older version.
