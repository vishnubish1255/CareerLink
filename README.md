# CareerLink

CareerLink is a professional networking web app for creating profiles, discovering other members, following professionals, and sharing resumes with followers. The frontend is built with React and Vite; the API uses Node.js, Express, and MongoDB.

## Features

- Register and sign in with a username, email, password, and profile headline.
- Browse and search professional profiles by name or profession.
- Follow or unfollow other members.
- Upload a PDF resume and let followers download it.
- Send authenticated messages through the contact form.

## Tech stack

- **Frontend:** React, Vite, React Bootstrap, Bootstrap
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB; resume files are stored using GridFS
- **Authentication:** JSON Web Tokens (JWT) and bcrypt password hashing

## Requirements

- Node.js 20.19 or newer
- npm
- MongoDB Community Server running locally

## Run locally

Start MongoDB first. In a terminal, configure and start the backend:

```bash
cd backend
npm ci
cp .env.example .env
```

Edit `backend/.env` and set `JWT_SECRET` to a random value of at least 32 characters. The example MongoDB URI uses the local database `careerlink`:

```env
PORT=8080
MONGODB_URI=mongodb://127.0.0.1:27017/careerlink
JWT_SECRET=your-random-secret-at-least-32-characters
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Run the API:

```bash
npm run dev
```

In a second terminal, install and start the frontend:

```bash
cd frontend
npm ci
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The API health check is available at `http://localhost:8080/api/health`.

## API routes

Protected routes require an `Authorization: Bearer <token>` header.

| Method | Route | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Check that the API is running |
| `POST` | `/api/auth/register` | Public | Create an account and its initial profile |
| `POST` | `/api/auth/login` | Public | Sign in and receive a JWT |
| `GET` | `/api/profiles` | Public | List profiles for browsing |
| `POST` | `/api/profiles` | Authenticated | Create or update the signed-in member's profile |
| `POST` | `/api/profiles/:id/connect` | Authenticated | Toggle following a profile |
| `POST` | `/api/profiles/resume` | Authenticated | Upload a PDF resume as multipart field `file` (maximum 10 MB) |
| `GET` | `/api/profiles/:id/resume` | Authenticated follower | Download a profile's resume |
| `POST` | `/api/contacts` | Authenticated | Store a contact message |

## Project structure

```text
gdg_project/
├── backend/
│   ├── .env.example
│   └── src/
│       ├── config/        # MongoDB connection
│       ├── controllers/   # Request handling and application logic
│       ├── middleware/    # JWT authentication
│       ├── models/        # Mongoose models
│       ├── routes/        # Express API routes
│       └── utils/         # Shared errors and response mapping
└── frontend/
    ├── index.html
    ├── vite.config.js
    └── src/
        ├── components/    # Page sections and interactive features
        ├── App.jsx
        └── main.jsx
```

## Data and security notes

- MongoDB stores users, profiles, and contact messages. GridFS stores resume file contents; profile documents keep the associated file ID and filename.
- Passwords are hashed before storage. Protected API requests use short-lived JWTs.
- Keep `backend/.env` private and do not commit it. The committed `.env.example` contains placeholders for local setup.
- Profile browsing is public; uploading resumes, following profiles, downloading resumes, and submitting contact messages require authentication. Resume downloads are limited to followers.
