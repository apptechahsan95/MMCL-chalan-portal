# MMCL Safety Challan Portal

Next.js portal for recording MMCL workplace safety warnings. It has a seeded administrator account, administrator-managed member logins, member and administrator challan views, a searchable register and a print-ready challan that can be saved to PDF.

## Supabase setup

1. Create a Supabase project.
2. In **SQL Editor**, run [`supabase/schema.sql`](./supabase/schema.sql).
3. Copy `.env.example` to `.env.local` and set the Supabase project URL, server-side secret key and a random `JWT_SECRET` with at least 32 characters. In PowerShell, generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` and put the result after `JWT_SECRET=`. Keep `SUPABASE_SECRET_KEY` and `JWT_SECRET` on the server; do not prefix them with `NEXT_PUBLIC_`.
4. Optionally set `ADMIN_PASSWORD` to a strong password (at least 12 characters). If it is not set, the seed command generates a one-time password and prints it once.
5. Install dependencies and seed the default admin:

   ```bash
   npm install
   npm run seed:admin
   ```

   The default login ID is `ADMIN01`. Set `ADMIN_MEMBER_ID` to change it.
6. Start the site with `npm run dev`.

## Vercel deployment

1. Import this repository into Vercel and keep the framework preset as **Next.js**. The default build command, `npm run build`, is correct.
2. In **Project Settings → Environment Variables**, add these variables for the **Production** environment (and Preview if you use preview deployments): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY`, and `JWT_SECRET`.
3. Add `ADMIN_MEMBER_ID`, `ADMIN_NAME`, and `ADMIN_PASSWORD` only if you want to control the seeded admin values. Do not expose `SUPABASE_SECRET_KEY` or `JWT_SECRET` with a `NEXT_PUBLIC_` prefix.
4. Deploy or redeploy after saving the variables. Run `npm run seed:admin` once from a trusted local machine after applying the Supabase schema; do not run the seed script as part of the Vercel build.

If the deployment builds successfully but login shows a database error, verify the variable names exactly and run [`supabase/fix-permissions.sql`](./supabase/fix-permissions.sql) in Supabase SQL Editor.

The admin creates each member account from **Members**. Members sign in with the member ID and password given to them. Passwords are stored as bcrypt hashes. The browser only talks to the Next.js API; the Supabase secret key stays server-side.

If an existing Supabase project reports `permission denied for table users` while seeding, or login reports a database error, run [`supabase/fix-permissions.sql`](./supabase/fix-permissions.sql) in **SQL Editor**, then rerun `npm run seed:admin`. This migration adds the `active` login column when missing and grants the required table access. Newer Supabase projects can revoke automatic table grants; the elevated service role still needs explicit SQL `GRANT`s to query tables. [Supabase documents this distinction between table grants and RLS](https://supabase.com/docs/guides/getting-started/api-keys).

## Challan behavior

- The form uses the employee, department, location, observation date/time, violation, HSE detail/comments, warning category, supervisor, penalty and area-incharge fields shown on the supplied safety warning form.
- The violation list and penalty schedule use the supplied document's 16 safety categories. The amount listed is charged on a second warning; a first warning is written, and a third warning shows the document's action-per-situation guidance.
- Challan numbers are assigned by a database trigger in the form `MMCL-YYYYMMDD-0001`, using Pakistan local date.
- Each submission records the signed-in member and timestamp. Members see their own challans; admins can review all members' records and filter by member, date and search text.
- Open any challan and choose **Print / Save PDF** to save a four-page PDF. It uses the supplied PDF pages as the form and penalty schedule, with worker details, selected violation, warning stage, submitting member and timestamp filled on page one. The shared register makes each submission available to the administrator.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase key (not used by the browser client yet) |
| `SUPABASE_SECRET_KEY` | Server-only database access key |
| `JWT_SECRET` | Server-side signed session key (32+ characters) |
| `ADMIN_MEMBER_ID` | Seeded admin ID; defaults to `ADMIN01` |
| `ADMIN_NAME` | Seeded admin display name |
| `ADMIN_PASSWORD` | Optional admin password; omitted means one-time random password |

## Stack

- Next.js App Router and TypeScript
- Supabase Postgres
- bcrypt password hashes and HTTP-only signed session cookie
- Browser print styles for PDF output
