# CipherGate

A full-stack JWT authentication service built for **Trainlyze Web Development Task 3, Project 2**. Its React interface supports registration, sign-in, session restoration, and role checks against an Express API.

## Features

- Email and password registration with bcrypt password hashing
- Expiring JWT access tokens and rotating refresh tokens in an HttpOnly cookie
- Session revocation on sign-out
- Protected profile and admin endpoints with `401` and `403` responses
- Persistent accounts and sessions in MongoDB

**Stack:** React, Vite, Node.js, Express, Mongoose, MongoDB Atlas

## Run locally

You’ll need **Node.js 20+**, npm, and a MongoDB Atlas cluster.

### 1. Install dependencies

Run from the CipherGate project folder. If you already installed both sets of dependencies, skip this step.

```sh
npm --prefix server ci
npm --prefix client ci
```

### 2. Configure MongoDB and JWT secrets

Copy `server/.env.example` to `server/.env` if the file does not exist. Fill in these variables.

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | Full MongoDB connection string |
| `MONGODB_DATABASE` | `ciphergate` |
| `JWT_ACCESS_SECRET` | A randomly generated signing secret |
| `JWT_REFRESH_SECRET` | A different randomly generated signing secret |
| `PORT` | `5001` |
| `CLIENT_ORIGIN` | `http://localhost:5174,http://127.0.0.1:5174` |

To generate the two secrets, run this command twice and save one output per variable.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

**Get the URI from Atlas.** Create a database user with read/write access to `ciphergate` and add your current public IP under **Network Access**. Open your cluster’s **Connect** dialog, choose **Drivers**, and select **Node.js**. Copy the connection string and replace the database credential placeholders. If SRV DNS resolution fails, turn off **SRV Connection String** and copy the full `mongodb://` URI with its generated options intact. [Atlas connection guide](https://www.mongodb.com/docs/atlas/driver-connection/)

Git ignores `server/.env`. Keep the database URI and signing secrets there for local development.

### 3. Start the server and client

Open two terminals in the **CipherGate project folder**.

**Terminal 1 · Express API**

```sh
npm --prefix server run dev
```

Wait for `CipherGate API listening on port 5001`. Check the API at [localhost:5001/api/health](http://127.0.0.1:5001/api/health).

**Terminal 2 · React frontend**

```sh
npm --prefix client run dev
```

Keep both terminals open and visit [localhost:5174](http://localhost:5174/). Vite forwards `/api` requests to the backend on port `5001`.

### Temporary demo

To try the interface without MongoDB, install both sets of dependencies and run this command from the project folder. Demo accounts and sessions are cleared when the process stops.

```sh
npm --prefix client run demo
```

Open [127.0.0.1:5174](http://127.0.0.1:5174/).

## API routes

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check API and database readiness |
| POST | `/api/auth/register` | Create an account with email and password |
| POST | `/api/auth/login` | Issue an access token and refresh cookie |
| POST | `/api/auth/refresh` | Rotate the refresh cookie and issue an access token |
| POST | `/api/auth/logout` | Revoke the session and clear the cookie |
| GET | `/api/auth/me` | Read the profile using a Bearer access token |
| GET | `/api/admin` | Require an active session and the admin role |

New accounts receive the `user` role. To demonstrate admin access, register a test account in the MongoDB-backed app, update that account’s `role` to `admin` in the `ciphergate.users` collection, then sign in again and choose **Check admin access**.

## Test and build

```sh
npm --prefix server test
npm --prefix client run build
```

The API lifecycle test uses an in-memory store. To check MongoDB persistence, register through the regular local app, restart the backend, and sign in with the same account again.

## Deploy to Render

1. Push the project to a public GitHub repository.
2. Create a Render Blueprint from the repository. The included `render.yaml` configures one service for both the web app and API.
3. Enter `MONGODB_URI` in Render’s environment settings and allow the Render service to connect in Atlas. Render generates the JWT secrets.
4. Open the deployed URL and verify registration, login, session restoration, and sign-out.
5. Submit the public GitHub repository URL and working deployment URL through the Trainlyze Google Form.

## Deploy to Vercel

1. Import the CipherGate GitHub repository in Vercel. Leave **Root Directory** at the repository root. The included `vercel.json` configures the install, build, output folder, and API rewrites.
2. Add these variables in the Vercel project before you deploy.

   | Key | Value |
   | --- | --- |
   | `MONGODB_URI` | Your full Atlas connection string |
   | `MONGODB_DATABASE` | `ciphergate` |
   | `JWT_ACCESS_SECRET` | A randomly generated signing secret |
   | `JWT_REFRESH_SECRET` | A different randomly generated signing secret |
   | `CLIENT_ORIGIN` | Optional exact HTTPS origin for a custom frontend domain, without a trailing slash |

3. Allow your deployed backend to reach your Atlas cluster. Keep the credentials in Vercel's environment settings.
4. Deploy. On the deployed domain, open `/api/health` and expect `{"status":"ok"}`. Then test registration, sign-in, page reload, and sign-out.

Both the built UI and the API share the same Vercel domain. For the default Vercel domains, keep **Automatically expose System Environment Variables** enabled so the backend can authorize the project and preview origins.

[Deploying with Vercel Functions](https://vercel.com/docs/functions/runtimes/node-js)
