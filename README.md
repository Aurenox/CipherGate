# CipherGate

CipherGate is a full-stack authentication and access management application developed as part of **Trainlyze Web Development Internship – Task 3, Project 2**.

The application provides user authentication, JWT-based session management, protected API endpoints, and role-based access control through a modern, responsive interface.

## Live Demo

https://cipher-gate-nine.vercel.app

## Features

- User registration and authentication
- Secure password hashing using bcrypt
- JWT-based access and refresh tokens
- Automatic session restoration
- HttpOnly refresh-token cookies
- Role-based access control
- Protected user and admin endpoints
- Secure logout and session revocation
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
| Password Security | bcrypt |
| Icons | Lucide React |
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

- Node.js 20 or later (Node.js 22 recommended)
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

### 3. Run the Backend

Open a terminal in the project root:

```bash
npm --prefix server run dev
```

Backend URL:

```text
http://localhost:5001
```

### 4. Run the Frontend

Open another terminal in the project root:

```bash
npm --prefix client run dev
```

Frontend URL:

```text
http://localhost:5174
```

Keep both terminals running while developing locally.

## Demo Mode

Run the application without configuring MongoDB:

```bash
npm --prefix client run demo
```

Demo accounts and sessions are temporary and cleared when the process stops.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | API and database health check |
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/auth/refresh` | Refresh the access token |
| POST | `/api/auth/logout` | Terminate the user session |
| GET | `/api/auth/me` | Retrieve the authenticated user profile |
| GET | `/api/admin` | Verify administrator access |

## Role-Based Access Control

CipherGate supports two user roles:

- **User:** Standard authenticated account.
- **Admin:** Account with administrator access.

New accounts are assigned the `user` role by default.

To grant administrator access for testing, update the required user's `role` field to `admin` in the MongoDB `ciphergate.users` collection and sign in again.

## Testing and Production Build

Run backend tests:

```bash
npm --prefix server test
```

Build the frontend:

```bash
npm --prefix client run build
```

## Deployment

CipherGate is deployed on Vercel using a unified architecture, where the React frontend and backend API share the same domain.

The included `vercel.json` handles build settings, output configuration, and API routing.

### Vercel Configuration

| Setting | Value |
|---|---|
| Root Directory | `./` |
| Framework Preset | Vite |
| Node.js | 22.x |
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

Configure these variables in the Vercel project settings and ensure MongoDB Atlas permits connections from the deployed backend.

## Developer

**Saurav B**

Developed as part of the Web Development Internship at **Trainlyze Technologies**.

GitHub: https://github.com/Aurenox
