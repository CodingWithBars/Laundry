# FreshFold

Multi-Role Laundry Management System built with Next.js (App Router + Server Actions) and a centralized `laundry_shop` MySQL/MariaDB database managed locally in XAMPP / phpMyAdmin.

## Architecture (Two App Modes)

FreshFold runs in two modes controlled by `NEXT_PUBLIC_APP_MODE` (or `APP_MODE`):

| Mode | Intended Host | Routes Available | Purpose |
| :--- | :--- | :--- | :--- |
| `local` *(default)* | Shop PC (XAMPP) | All pages including `/staff`, `/dashboard`, `/orders`, `/orders/new`, `/appointments`, `/services`, `/customers`, `/payments`, `/inventory`, `/users`, `/shops` | Admin & staff operations, first-time setup, customer login creation, and phpMyAdmin query tests. |
| `customer` | Vercel (Public Web) | `/`, `/login`, `/dashboard`, `/services`, `/appointments`, `/orders`, `/payments` | Customer-only portal to check available services, book drop-off slots, and track orders/balances. Staff routes are redirected and staff actions are blocked on the server. |

> **Customer accounts** are created by shop staff during store visits from **Customers** → **Users** → **Add customer login** (there is no public self-registration).

## Roles

- **admin**: Full shop control, user/password management, settings, orders, payments, and inventory.
- **manager**: Shop operations, orders, payments, inventory, services, customers, and non-admin accounts.
- **cashier**: Customers, orders, appointments, and payment collection.
- **attendant**: Order processing (`received` → `washing` → `drying` → `folding` → `ready`), appointments, and inventory.
- **driver**: Ready, out-for-delivery, and completed delivery tickets.
- **customer**: Own appointments, own orders with live status timeline, own payment balances/receipts, and available services.

## Local Run (Admin & Staff + XAMPP)

1. Start **MySQL** (and **Apache** for phpMyAdmin) in XAMPP.
2. Install and start the app:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (or pass `-p 3002` if port 3000 is busy).  
Database connection defaults live in `.env.local`: host `127.0.0.1`, port `3306`, user `root`, empty password, database `laundry_shop`.

## phpMyAdmin Setup & Query Test Order

1. Open [http://localhost/phpmyadmin](http://localhost/phpmyadmin).
2. Import the SQL files **in this exact order**:
   1. `sql/laundry_schema.sql` — creates `laundry_shop`, tables, triggers, views, and original seed rows.
   2. `sql/appointments.sql` — adds shop drop-off hours/slot columns and the `appointment` table.
   3. `sql/remove_branches.sql` *(optional)* — keeps only the single shop (`shop_id = 1`) and adds the single-shop trigger.
   4. `sql/sample_query_data.sql` — loads FreshFolds Banaybanay sample staff, customers, 20 services, orders, payments, refunds, inventory, audit log, and sample drop-off appointments.
3. Open `laundry_shop` → **SQL** tab, then paste and run sections **A–E** from `sql/sample_queries.sql`.

Sample logins (after importing `sql/sample_query_data.sql`):
- Sample staff password: `FreshFold1` (e.g., `cashier.banaybanay`, `attendant.banaybanay`, `driver.banaybanay`)
- Sample customer password: `Customer1` (e.g., `ana.customer`, `carla.customer`, `gina.customer`)

### Starting from a Clean Empty Database

To start fresh with no demo rows:

```bash
C:\xampp\mysql\bin\mysql.exe -h 127.0.0.1 -P 3306 -u root < sql/clear_demo_data.sql
```

Then visit `/staff` to create the first admin login, open **Shop** → **Add shop** to create the single shop record, and add services, customers, staff, inventory, orders, and payments from the app.

## Security Notes

- Authentication uses HMAC-SHA256 signed `HttpOnly` cookies (`freshfold_session`), never trusting client `localStorage` user IDs.
- Public visitors only receive active shop and active service data. Signed-in customers only receive their own orders, payments, refunds, and appointments plus anonymous slot booking counts.
- Managers cannot reset passwords or deactivate `admin` accounts.
- In production `customer` mode, set a strong `SESSION_SECRET` (at least 16 characters).

## Reset a Locked Admin Password

Staff and customer passwords can be reset from **Users**. If the admin login itself is locked, run this on the shop PC after MySQL is started:

```bash
npm run reset-admin -- fresh@fold NewPassword1
```

## Phase 5 — Local XAMPP + Tunnel → Vercel (Option B)

The app code, DB pool (`src/lib/db.ts`), transaction locks, `stock_movement` ledger, `audit_log` writes, and `/api/health` endpoint are ready for **Option B: Local XAMPP + ngrok TCP Tunnel → Vercel Customer Web**.

1. **Start XAMPP MySQL** and verify local connectivity:

```bash
npm run db:check
```

2. **Create a restricted MySQL user** in phpMyAdmin:
   - Edit `sql/setup_tunnel_user.sql` and replace `CHANGE_ME_STRONG_PASSWORD` with a strong password.
   - Run it in phpMyAdmin's SQL tab as `root` (grants `SELECT, INSERT, UPDATE` on `laundry_shop.*` only).

3. **Start the TCP tunnel on the shop PC** (keep this window and XAMPP MySQL open while customers use the site):

```powershell
.\scripts\start-xampp-tunnel.ps1
```

   *(Pass `-RemoteAddr <your-reserved-address>` if you have a reserved ngrok TCP address.)*

4. **Deploy to Vercel** with these Environment Variables (see `.env.example`):
   - `NEXT_PUBLIC_APP_MODE=customer`
   - `SESSION_SECRET=<random-32+-char-string>`
   - `MYSQL_HOST=<host from ngrok tcp://HOST:PORT>`
   - `MYSQL_PORT=<port from ngrok tcp://HOST:PORT>`
   - `MYSQL_USER=freshfold_web`
   - `MYSQL_PASSWORD=<password from sql/setup_tunnel_user.sql>`
   - `MYSQL_DATABASE=laundry_shop`
   - `MYSQL_SSL=false` *(set `true` only if your tunnel/DB endpoint terminates TLS)*

5. **Verify live connectivity**:
   - Open `https://<your-vercel-app>/api/health` and confirm `{"ok":true,"mode":"customer","database":"laundry_shop"}`.
   - Test end-to-end: customer books on Vercel → staff receives & updates locally → customer tracks status/balance on Vercel → verify rows and `audit_log` in phpMyAdmin.
