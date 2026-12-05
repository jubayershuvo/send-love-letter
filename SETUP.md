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

## Templates and share links

There are three templates, managed separately in the dashboard:

| Template | Form | Share link |
| --- | --- | --- |
| 💌 Love Letter | flowers, songs with lyrics, letter | `/<username>/love/<name>` |
| 🎂 Birthday letter | messages, photo ATM, balance, one song | `/<username>/birthday-wish/<name>` |
| 🌸 Flower gift | gift box, flower rain, quote card, 4-digit lock, photo wall, letter, one song | `/<username>/flower/<name>` |

Old Love Letter links `/<username>/<name>` (and `/love/<username>/<name>`) keep working. A link with the wrong template in it
is forwarded to the right one.

**After updating, run `supabase/schema.sql` again** (it is safe to re-run). It adds the `template` column,
adds the `flower` template, allows 4 to 8 digit lock codes for Birthday letters and reserves the `love` and `birthday` usernames.
Until it is run, Love Letters keep working and the Birthday letter form shows a "Database not up to date" message.

The Birthday letter player lives in `public/bday-player/` and the Flower gift player in `public/flower-player/` (plain HTML/JS, shown in an iframe). It receives all of its
data (name, texts, photos, song) from the surprise; nothing personal is hard-coded there.
