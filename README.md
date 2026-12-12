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
