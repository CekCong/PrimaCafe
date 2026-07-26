# Prima Cafe

Prima Cafe is a full-stack cafe ordering and operations system. Customers can create an account, browse the menu, manage a cart, and place orders, while staff can manage orders, payments, customer accounts, and product availability from a dedicated dashboard.

## Live Website

**[Open Prima Cafe](https://prima-cafe.vercel.app/)**

## Tech Stack

### Frontend

- React 19 with TypeScript
- Vite
- React Router
- Axios
- Bootstrap and custom CSS

### Backend

- Node.js 22+
- Express 5
- PostgreSQL with `pg` (designed for a Supabase Postgres database)
- JSON Web Tokens stored in HTTP-only cookies
- bcrypt password hashing
- Helmet, CORS, rate limiting, and Morgan request logging

### Deployment

- Vercel
- Supabase/PostgreSQL for the hosted database

## Functionalities

### Customer

- Create an account and sign in securely
- Browse products by category
- View product availability
- Add products to the cart and update quantities
- Persist the cart in the database
- Review the order total and submit an order
- View the latest order summary
- Track account credit, reward points, and membership tier

### Staff

- Sign in through a protected staff portal
- View today's orders or the complete order history
- Filter orders by pending, paid, or served status
- Record cash payments and calculate change
- Process payments using customer account credit
- Update order status and print receipts
- View order, pending-order, and revenue metrics
- Search for customers by phone number
- Edit customer details and membership tiers
- Top up customer credit and deduct reward points
- Mark menu products as available or unavailable
- Record sensitive staff actions in an audit log

## Run Locally

### Prerequisites

- [Node.js](https://nodejs.org/) 22.12 or newer
- npm
- A PostgreSQL database (a Supabase Postgres project can be used)

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd PrimaCafe
```

### 2. Set up the database

Run [`database/schema.sql`](database/schema.sql) in your PostgreSQL database. This creates the required tables and inserts the initial product catalogue.

The staff table is not seeded by the schema. Add a staff account with a bcrypt-hashed password before using the staff portal.

### 3. Configure the environment files

The project can use two environment files locally:

| File | Used by | Purpose | Required locally? |
| --- | --- | --- | --- |
| `.env` | Express backend | Stores the database connection, authentication secret, CORS settings, and server configuration | Yes |
| `frontend/.env.local` | Vite frontend | Overrides the URL used by the browser to contact the backend API | No; the app already defaults to `http://localhost:5000/api` |

#### Root `.env` — backend configuration

Create `.env` in the project root, next to this README:

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DATABASE
JWT_SECRET=replace-with-a-long-random-secret
FRONTEND_URLS=http://localhost:5173
BACKEND_HOST=127.0.0.1
BACKEND_PORT=5000
NODE_ENV=development
COOKIE_SAME_SITE=lax
```

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Full PostgreSQL/Supabase connection string used by the Express API |
| `JWT_SECRET` | Secret used to sign and verify member and staff login tokens |
| `FRONTEND_URLS` | Browser origins allowed to call the API; separate multiple origins with commas |
| `BACKEND_HOST` | Network address on which the local Express server listens |
| `BACKEND_PORT` | Port used by the local Express server |
| `NODE_ENV` | Selects development or production behaviour, including secure cookie handling |
| `COOKIE_SAME_SITE` | Controls whether authentication cookies can be sent across sites |

Do not commit the root `.env` because it contains secrets.

#### `frontend/.env.local` — optional frontend override

The frontend already uses `http://localhost:5000/api` by default, so this file is not required for the standard local setup. Create `frontend/.env.local` only if the backend runs at a different URL:

```env
VITE_API_URL=http://localhost:5000/api
```

Variables beginning with `VITE_` are included in the browser bundle and must never contain passwords, database connection strings, JWT secrets, or other private values. Keep `.env.local` out of source control as a local configuration file.

### 4. Install dependencies

```bash
cd backend
npm ci

cd ../frontend
npm ci
```

### 5. Start the application

Open two terminals from the project root.

Terminal 1 — backend:

```bash
cd backend
npm run dev
```

Terminal 2 — frontend:

```bash
cd frontend
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The staff portal is available at [http://localhost:5173/staff/login](http://localhost:5173/staff/login).

## Useful Commands

| Command         | Location    | Purpose                            |
| --------------- | ----------- | ---------------------------------- |
| `npm run dev`   | `frontend/` | Start the Vite development server  |
| `npm run build` | `frontend/` | Type-check and build the frontend  |
| `npm run lint`  | `frontend/` | Run ESLint                         |
| `npm run dev`   | `backend/`  | Start the API with Node watch mode |
| `npm start`     | `backend/`  | Start the API normally             |
| `npm test`      | `backend/`  | Run the backend tests              |

## Deploy to Vercel

The root [`vercel.json`](vercel.json) describes the frontend and backend services and routes `/api/*` requests to the Express backend. The frontend's [`frontend/vercel.json`](frontend/vercel.json) provides the single-page application fallback used by React Router.

1. Import the repository into Vercel and use the repository root as the project directory.
2. Add the following environment variables in **Project Settings → Environment Variables**. These replace the local `.env` files after deployment; do not upload either file to Vercel:

   ```env
   DATABASE_URL=your-production-postgres-connection-string
   JWT_SECRET=your-production-random-secret
   FRONTEND_URLS=https://prima-cafe.vercel.app
   NODE_ENV=production
   COOKIE_SAME_SITE=lax
   VITE_API_URL=/api
   ```

   The backend reads `DATABASE_URL`, `JWT_SECRET`, `FRONTEND_URLS`, `NODE_ENV`, and `COOKIE_SAME_SITE`. Vite reads `VITE_API_URL` while building the frontend. Vercel provides the host and port for the deployed server, so `BACKEND_HOST` and `BACKEND_PORT` are only needed for local development.

3. Deploy the project.
4. After Vercel assigns the production domain, ensure that exact origin is included in `FRONTEND_URLS`, then redeploy if it changed.

For preview deployments, add each allowed preview origin to the comma-separated `FRONTEND_URLS` value. If the frontend and API are deployed on different domains, HTTPS cross-site cookies require `COOKIE_SAME_SITE=none`; keep both services on the same Vercel domain when possible.

## Project Structure

```text
PrimaCafe/
├── backend/            # Express API, authentication, and business logic
├── database/           # PostgreSQL schema and initial product data
├── frontend/           # React and Vite client
├── vercel.json         # Vercel service routing
├── .env                # Environment File
└── README.md
```

## Security Notes

- Keep `DATABASE_URL` and `JWT_SECRET` out of source control.
- Use a unique, long, randomly generated JWT secret in production.
- Store only bcrypt password hashes in the `members` and `staff` tables.
- Restrict `FRONTEND_URLS` to trusted application origins.
