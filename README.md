# CipherGate

CipherGate is the Project 2 authentication service. It uses Express, MongoDB, bcrypt and JWTs.

## Local API setup

1. Run `npm ci` in `server`.
2. Copy `.env.example` to `.env` in the same folder. Set `MONGODB_URI` to your MongoDB connection string. The database defaults to `ciphergate`.
3. Generate two distinct signing secrets by running this command twice. Set them as `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` in `.env`.

   ```sh
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

4. Run `npm run dev`. The API listens at `http://127.0.0.1:5001`.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check the API |
| POST | `/api/auth/register` | Create an account with email and password |
| POST | `/api/auth/login` | Get an access token and refresh cookie |
| POST | `/api/auth/refresh` | Rotate the cookie and issue an access token |
| POST | `/api/auth/logout` | Revoke the session and clear the cookie |
| GET | `/api/auth/me` | Read the profile using a bearer access token |
| GET | `/api/admin` | Check admin access using a bearer access token |

Run `npm test` in `server` for the API lifecycle test. It uses an in-memory data store.

## Run the web app

With the API running, open a second terminal in the project folder:

```sh
cd client
npm ci
npm run dev
```

Open http://localhost:5174. The frontend proxies API requests to port 5001. Keep both terminals running.

Register an account, sign in, and open the dashboard to check your session or test admin access. New accounts receive the user role. The browser keeps the access token in memory and restores the session after a reload through the refresh cookie.

Run `npm run build` in `client` to create the production bundle. With the API running, use `npm run preview` to check the built frontend locally.

## Run a temporary demo

After installing dependencies in both `server` and `client`, run this from the CipherGate folder:

```sh
npm --prefix client run demo
```

Open http://127.0.0.1:5174. This command starts both the frontend and API. Demo accounts and sessions are kept in memory until the command stops.
