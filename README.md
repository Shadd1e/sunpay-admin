# SunPay Admin Dashboard

Internal administration dashboard for Sun Jade Nigeria Limited — SunPay platform.

## Setup

### 1. Environment Variables

Copy the example file and fill in your values from the Supabase dashboard:

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

> The Service Role Key has full database access. Never commit it to Git.

### 2. Run Locally

```bash
npm run dev
```

Open http://localhost:3000 — sign in with the super_admin account.

### 3. Database Requirements

Run this SQL in the Supabase SQL editor if not done already:

```sql
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS admin_role text;

CREATE TABLE IF NOT EXISTS system_settings (
  key text PRIMARY KEY,
  value text,
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS app_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level text,
  event text,
  data jsonb,
  user_id uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

UPDATE profiles
SET role = 'admin', admin_role = 'super_admin'
WHERE email = 'sunpayngltd@gmail.com';
```

### 4. Deploy to Vercel

1. Push to a private GitHub repository
2. Import on vercel.com
3. Add environment variables in Vercel dashboard (Settings → Environment Variables)
4. Deploy — dashboard live at your Vercel URL
5. Set custom domain: admin.sunpay.com.ng

## Admin Roles

| Role | Permissions |
|------|-------------|
| `super_admin` | Full access — settings, logs, admin management, all data |
| `operations` | Approve merchants, manage users, process withdrawals, send promotions |
| `support` | Read-only — view users, transactions, applications |

## Pages

| Route | Description |
|-------|-------------|
| `/` | Dashboard — stats and recent activity |
| `/users` | User management — search, suspend, credit SC |
| `/merchants` | Applications and active merchant management |
| `/transactions` | All transactions with filters and CSV export |
| `/withdrawals` | Withdrawal queue — mark complete or failed |
| `/promotions` | Send promotional SunCoins |
| `/settings` | System configuration (super_admin only) |
| `/logs` | Application logs viewer (super_admin only) |
| `/admins` | Admin account management (super_admin only) |
