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

## Dashboard pages

The dashboard has a shared top nav (Overview, Love Letters, Birthday, Flower gifts, My Music) and one manage page per template.

| Page | URL |
| --- | --- |
| Overview (counts, recent surprises) | `/dashboard` |
| One template's list: share, QR, open, edit, delete, select + bulk delete | `/dashboard/template/<love \| birthday \| flower>` |
| Create a surprise | `/dashboard/template/<template>/new` |
| Edit a surprise | `/dashboard/template/<template>/<id>/edit` |
| Your music: upload, edit, delete, saved songs, marketplace | `/dashboard/music` |

The old URLs `/dashboard/new?template=...` and `/dashboard/<id>/edit` forward to the new ones.
Birthday letter and Flower gift accept up to 100 photos each (`MAX_MEMORIES` in `lib/birthday.ts`, `MAX_FLOWER_PHOTOS` in `lib/flower.ts`).
No SQL change is needed for any of this.

## Adding a new template later

The dashboard nav always has three entries (Overview, Templates, My Music). A new template only adds a row to the Templates menu, so the nav never gets crowded.

1. `lib/birthday.ts`: add the key to `TEMPLATE_KEYS`, then fill `TEMPLATES` (label, emoji, blurb) and `TEMPLATE_PATH` (share link part). TypeScript errors until both are done.
2. `components/platform/template-forms.tsx`: add its create / edit form to `TEMPLATE_FORMS` (same rule: TypeScript errors until it exists).
3. Optional: a colour in `components/platform/template-theme.ts` (pink is used when missing).
4. `supabase/schema.sql`: add the key to the `surprises_template_check` list and run it again.
5. Visitor side: render it in `components/SurprisePage.tsx`, and add its QR look in `lib/qr.ts` / `QrModal.tsx` if you want a custom one.

The overview cards, the Templates menu, the list pages and the new / edit routes need no other change.

## Same path in different templates

One person can reuse a path once per template: `/jubayer/love/akash` and `/jubayer/flower/akash` (and `/jubayer/birthday-wish/akash`) can all exist.
Inside one template a path is still unique. **Run `supabase/schema.sql` again** for this: it changes the unique rule to owner + template + path
and makes the public lookups and the lock-code check take the template of the link.
Old Love Letter links `/<username>/<path>` keep working.
