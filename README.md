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

### Get the MongoDB connection string

1. Open [MongoDB Atlas](https://cloud.mongodb.com/) and select your cluster.
2. In Atlas, create a database user with read/write access to the `ciphergate` database. Add your current IP address under **Network Access** for local development.
3. Go to **Clusters → Connect → Drivers → Node.js**. Copy the generated connection string and replace its credentials with your database username and password.
4. Set `MONGODB_URI` in `server/.env`. If SRV DNS resolution fails, turn off **SRV Connection String** in the same Atlas dialog and copy the full `mongodb://` URI, including the options Atlas provides.

The connection string belongs in `server/.env` locally and in Render's backend environment variables when hosted. Git ignores the local `.env` file.

[MongoDB Atlas driver connection guide](https://www.mongodb.com/docs/atlas/driver-connection/)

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

## Deploy to Render

1. Push CipherGate to its own public GitHub repository.
2. Create a Render Blueprint from that repository. Render reads the included `render.yaml` and uses one web service for the React app and Express API.
3. Supply `MONGODB_URI` as a Render environment secret. Permit the Render service to connect to your Atlas cluster and give its database user access to the `ciphergate` database. Render generates both JWT secrets.
4. After deployment, open the Render URL. Confirm registration and login, then reload the page and check that the session restores. Use `/api/health` to check database connectivity.
5. Submit the public GitHub repository and working Render URL through the Trainlyze Google Form.
