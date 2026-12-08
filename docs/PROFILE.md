# Phase 11: Profile section on the landing page (LinkedIn-style)

## Setup
1. Supabase > SQL Editor: run `phase11_profile.sql` (safe to run again; works with your existing
   `profile` table). It also fixes "permission denied for table projects / site_settings / profile".
2. Unzip over your project (overwrite), then `npm install` and `npm run dev`.
3. Sign in > Admin > **Profile**. Upload your photo, fill in, **Save profile**.
4. Open the home page: a **Profile** link appears in the top menu and the section appears
   right after "About" (or before "Contact" if there is no About).

## Files
- `app/page.tsx` (overwritten): the only existing file changed besides `app/admin/page.tsx`.
  If you had edited `app/page.tsx` yourself, re-apply your edits.
- New: `lib/profile.ts`, `components/profile/*`, `components/admin/ProfileForm.tsx`, `app/admin/profile/page.tsx`

## Notes
- The section stays hidden until a profile with a name is saved. To hide it later, clear the name... or
  simply keep it; there is no extra setting to manage.
- Your old "About" section (Admin > Landing page) is separate. Hide it there if the profile replaces it.
- Photo and cover use the same upload as project thumbnails (under 8 MB; JPG/PNG/WEBP).
- Experience: leave End empty for "Present". About: a line starting with "-" becomes a bullet.
- Only https:// links are shown.
