# Grand Vista Events Centre: Admin

The back office for Grand Vista Events Centre: bookings, clients and vendors,
inventory, incidents and monthly reports, in one web app that works on phones
and computers. Only admins can sign in.

Built with **Next.js** (TypeScript) and **Supabase** (PostgreSQL database and
login). Bookings can be copied to a **Google Calendar** automatically.

## What it does

| Area | What you can do |
| --- | --- |
| **Bookings** | Book the Indoor Hall (GHC 22,000), Outdoor Space (GHC 10,000) and rooms for a client and event type, with dates and times, guests, price and deposit. Record payments (cash, MoMo, bank, card) and the payment status works itself out: unpaid, part paid, deposit paid, paid. Add vendors and set aside tables, chairs and cloths. Mark tentative, confirmed, completed or cancelled. |
| **No double bookings** | The database refuses to book a space twice for overlapping times, and the app tells you which booking is in the way. Cancelled bookings free their spaces. |
| **Clients & vendors** | A directory of everyone you meet, with notes, searchable, and each one's booking history. |
| **Inventory** | Table cloths, square tables, round tables and chairs (add more kinds any time). Every stock change is logged with a reason. You can't set aside more chairs than you own for events at the same time. |
| **Incidents** | Damage, injuries and complaints, optionally linked to a booking, space or item, with cost and how it was resolved. |
| **Reports** | Per month: events, booked value, money collected and still owed, cash received by payment method, breakdown by event type and by client, a 12-month view, and a CSV download of the month's bookings. |
| **Spaces** | Change prices and capacity, and add prices for the dressing room, meeting room and kitchen once decided. |
| **Google Calendar** | Every booking appears on a shared Google Calendar and stays updated. Cancelled bookings are removed. |

## Setting it up (one time)

You need three free accounts: **Supabase** (database), **Vercel** (to put the
website online) and **Google Cloud** (only for the calendar).

### 1. Create the Supabase project

1. Sign up at [supabase.com](https://supabase.com) and click **New project**.
   Name it `grand-vista`, set a strong database password (save it somewhere
   safe), and pick the region closest to Ghana.
2. When it's ready, open **SQL Editor**, click **New query**, paste the whole
   of [`supabase/migrations/20261220000000_initial_schema.sql`](supabase/migrations/20261220000000_initial_schema.sql)
   and click **Run**. This creates all the tables, the double-booking rule, and
   the starting spaces, event types and inventory items.
3. Turn off public sign-ups so nobody else can create an account:
   **Authentication → Sign In / Providers → turn off "Allow new users to sign up"**.
4. Create the admin login: **Authentication → Users → Add user → Create new user**.
   Enter the admin's email and a password, tick **Auto Confirm User**.
5. Make that user an admin. In **SQL Editor**, run (with the real email and name):

   ```sql
   insert into public.admins (user_id, full_name)
   select id, 'Admin Name' from auth.users where email = 'admin@example.com';
   ```

   Repeat steps 4 and 5 for each extra admin.
6. Get the keys: click **Connect** at the top (or **Project Settings → API Keys**)
   and copy the **Project URL** and the **publishable key** (`sb_publishable_…`).
   Older projects call it the **anon key**; that works too.

### 2. Put the website online (Vercel)

1. Sign up at [vercel.com](https://vercel.com) with your GitHub account.
2. **Add New → Project**, pick the `Grand-vista-events-` repository, and click **Import**.
3. Under **Environment Variables** add:
   - `NEXT_PUBLIC_SUPABASE_URL` = the Project URL
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = the publishable key
4. Click **Deploy**. You'll get an address like `grand-vista-events.vercel.app`.
5. Back in Supabase: **Authentication → URL Configuration → Site URL** = that address.

### 3. Connect Google Calendar (optional, can be done later)

1. In Google Calendar (signed in as the Grand Vista Google account), create a
   new calendar called **Grand Vista Bookings**. In its **Settings → Integrate
   calendar**, copy the **Calendar ID**.
2. Go to [console.cloud.google.com](https://console.cloud.google.com), create a
   project called `grand-vista`, then **APIs & Services → Library → Google
   Calendar API → Enable**.
3. **IAM & Admin → Service Accounts → Create service account**, name it
   `grand-vista-calendar`, skip the optional steps. Open it, go to **Keys → Add
   key → Create new key → JSON**. A file downloads; keep it private.
4. Back in Google Calendar, on the Grand Vista Bookings calendar: **Settings →
   Share with specific people → Add people** → paste the service account's
   email (`…@….iam.gserviceaccount.com`) → **Make changes to events**.
5. In Vercel → **Settings → Environment Variables**, add:
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL` = `client_email` from the JSON file
   - `GOOGLE_PRIVATE_KEY` = `private_key` from the JSON file (the whole thing, including `-----BEGIN PRIVATE KEY-----`)
   - `GOOGLE_CALENDAR_ID` = the Calendar ID from step 1
6. Redeploy (**Deployments → … → Redeploy**). Existing bookings can be pushed
   to the calendar with **Sync now** on each booking page.

If the calendar is not set up, or Google is down, bookings still save normally.

## Working on the code

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

To run a private copy of the database on your own computer instead (needs Docker):

```bash
npx supabase start           # prints a local URL and publishable key for .env.local
```

The local database gets the same schema from `supabase/migrations/`. Create a
user in the local Studio (http://127.0.0.1:54323) and add them to `admins` as above.

### How it's organised

- `supabase/migrations/` – the database: tables, the double-booking rule
  (an exclusion constraint on `booking_spaces`), the inventory check, the
  `booking_overview` view that works out payment status, and row level
  security so only admins can read or write anything.
- `src/app/(admin)/` – the pages: dashboard, bookings, clients, vendors,
  inventory, incidents, reports, spaces. Each folder has an `actions.ts` with
  the server actions that save data.
- `src/app/login/` – sign in and sign out.
- `src/lib/google-calendar.ts` – the calendar sync.
- `src/proxy.ts` – keeps the login session fresh and sends signed-out visitors to the login page.

Times are entered and shown in Ghana time (GMT). Money is in Ghana cedis (GHC).

## Not built yet

- Mobile app (the website already works on phones; a native app can reuse the same Supabase database).
- Prices for the dressing room, meeting room and kitchen (set them on the Spaces page when decided).
- Staff accounts with fewer permissions than admin.
