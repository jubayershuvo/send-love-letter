# Multi-user setup (Google login + shareable surprises)

Share links look like `https://yoursite.com/<username>/<custom-path>`.

## 1. Supabase (free)
1. Create a project at https://supabase.com
2. **SQL Editor** → paste everything from `supabase/schema.sql` → Run.
3. **Authentication → Providers → Google**: enable it.
   - Create OAuth credentials in Google Cloud Console (Web application).
   - Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
   - Paste the Client ID + Secret into Supabase.
4. **Authentication → URL Configuration**
   - Site URL: your domain (or `http://localhost:3000` while testing)
   - Redirect URLs: add `http://localhost:3000/auth/callback` and `https://yoursite.com/auth/callback`

## 2. Environment variables
Copy `.env.local.example` to `.env.local` and fill in the two values (`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`)
(Supabase → Project Settings → API Keys → the "publishable" key). Add the same two variables in Vercel → Settings → Environment Variables.

## 3. Run
```
npm install
npm run dev
```
- `/` landing, `/login` Google sign-in, `/dashboard` your surprises
- `/demo` the original single demo
- `/<username>/<path>` the shared surprise

## Notes
- The lock code is checked on the server (it is never sent to the visitor's browser).
- A 3–4 digit code can still be guessed by trying every number, so use 6+ digits for real privacy.
- Songs, tulip notes and the letter text are still the shared defaults from `data/config.ts`;
  the name, code, signature and the two photos are per person.
