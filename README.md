# CipherGate

CipherGate is a full-stack authentication and access management application that provides secure user authentication, JWT-based session management, and role-based access control through a modern, responsive interface.

## Live Demo

https://cipher-gate-nine.vercel.app

## Features

- User registration and login
- Secure password hashing using bcrypt
- JWT access and refresh tokens
- Automatic session restoration
- HttpOnly refresh-token cookies
- Role-based access control (RBAC)
- Protected user and administrator endpoints
- Session revocation and secure logout
- Persistent MongoDB database
- Responsive user interface

## Tech Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| Password Hashing | bcrypt |
| Deployment | Vercel |

## Project Structure

```text
CipherGate/
├── api/
│   └── gateway.mjs
├── client/
│   ├── src/
│   ├── scripts/
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── src/
│   ├── .env.example
│   └── package.json
├── .gitignore
├── package.json
├── vercel.json
├── render.yaml
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm
- MongoDB Atlas account
- Git

### 1. Install Dependencies

Run the following commands from the project root:

```bash
npm --prefix server ci
npm --prefix client ci
```

### 2. Configure Environment Variables

Create a `.env` file inside the `server` directory using `.env.example` as a reference.

```env
PORT=5001
MONGODB_URI=your_mongodb_connection_string
MONGODB_DATABASE=ciphergate
JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
CLIENT_ORIGIN=http://localhost:5174,http://127.0.0.1:5174
```

Generate secure JWT secrets using:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Run the command twice to generate two different secrets.

Never commit the `.env` file or expose database credentials and JWT secrets.

### 3. Start the Backend

Open a terminal in the project root:

```bash
npm --prefix server run dev
```

Backend URL:

```text
http://localhost:5001
```

### 4. Start the Frontend

Open another terminal in the project root:

```bash
npm --prefix client run dev
```

Frontend URL:

```text
http://localhost:5174
```

Keep both terminals running during local development.

## Demo Mode

To explore the application without configuring MongoDB:

```bash
npm --prefix client run demo
```

Demo accounts and sessions are temporary and cleared when the process stops.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Check API and database health |
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/auth/refresh` | Refresh the access token |
| POST | `/api/auth/logout` | Revoke the user session |
| GET | `/api/auth/me` | Retrieve the authenticated profile |
| GET | `/api/admin` | Verify administrator access |

## Role-Based Access Control

CipherGate supports two user roles:

- **User:** Standard authenticated account with access to protected user resources.
- **Admin:** Account with access to administrator-protected endpoints.

New accounts receive the `user` role by default.

To grant administrator access for testing, update the selected user's `role` field to `admin` in the `ciphergate.users` MongoDB collection and sign in again.

## Testing

Run backend tests:

```bash
npm --prefix server test
```

Create a production frontend build:

```bash
npm --prefix client run build
```

## Deployment

CipherGate uses a unified Vercel deployment architecture, allowing the React frontend and Express API to operate under the same domain.

The included `vercel.json` handles build configuration and API routing.

### Vercel Configuration

| Setting | Value |
|---|---|
| Root Directory | `./` |
| Framework Preset | Vite |
| Node.js Version | 22.x |
| Build Command | `npm --prefix client run build` |
| Output Directory | `client/dist` |
| Install Command | `npm --prefix client ci --include=dev && npm --prefix server ci --omit=dev` |

### Production Environment Variables

```env
MONGODB_URI=your_mongodb_connection_string
MONGODB_DATABASE=ciphergate
JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
CLIENT_ORIGIN=https://cipher-gate-nine.vercel.app
```

Add these variables in the Vercel project settings and configure MongoDB Atlas network access to allow backend connections.

## Security

- Passwords are hashed before database storage.
- Access tokens have a limited lifetime.
- Refresh tokens are rotated and stored in HttpOnly cookies.
- Protected endpoints enforce authentication and authorization.
- Sessions are revoked upon logout.
- Sensitive credentials are managed through environment variables.

## Developer

**Saurav B**

GitHub: https://github.com/Aurenox
