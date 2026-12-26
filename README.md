# SocialConnect — Full Stack Social Post Application

A production-ready full-stack social media web application inspired by the TaskPlanet Social Page and LinkedIn feed. Built with React, Vite, pure CSS3, Node.js, Express.js, MongoDB Atlas (Mongoose), JWT authentication, Multer, and Cloudinary.

---

## Project Overview

**SocialConnect** enables users to register and log in securely, publish text-only posts, image-only posts, or combined text-and-image posts, interact via likes and comments, inspect who liked or commented on any post, search posts by content or username, manage their own profile, and toggle dark mode across desktop and mobile devices.

---

## Features

### Core Features
- **Authentication & Security:** User registration (`signup`), login, logout, password hashing with `bcryptjs`, JWT authentication (supporting both HttpOnly cookies and Bearer tokens), rate limiting, Helmet security headers, strict CORS, and NoSQL injection sanitization.
- **Post Creation:** Create text-only, image-only, or text + image posts with live client-side image preview, remove-image control, 5 MB file size limit, and JPG/JPEG/PNG/WEBP validation.
- **Cloud Image Hosting:** Persistent image uploads via Multer memory storage streamed directly to **Cloudinary**.
- **Social Feed:** Public feed sorted newest-first with pagination (10 posts per page + Load More), loading skeletons, and empty states.
- **Likes & Likers List:** Toggle like/unlike atomically (prevents duplicate likes) and click the like summary to view a modal listing every user who liked the post.
- **Comments:** Expandable comment section displaying commenter usernames, timestamps, comment submission, and delete-own-comment support.
- **Post Ownership Controls:** Delete own posts with a confirmation modal; backend enforces ownership (`403 Forbidden` for unauthorized deletion attempts).

### Bonus Features Implemented
- **Search Posts & Authors:** Debounced search bar filtering posts by text content or author username.
- **User Profile Page:** Displays user details, total posts created, total likes received, and the user's own post history.
- **Dark Mode Toggle:** Persisted light/dark theme using CSS custom properties.
- **Image Zoom Modal:** Click any feed image to inspect it full-size.
- **Post Sharing:** Uses Web Share API when available with clipboard fallback.
- **Toast Notifications:** Non-intrusive toast feedback for actions and errors.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite, React Router DOM v6, Axios, Lucide React, Pure CSS3 (CSS Variables, Flexbox, Grid, Media Queries) |
| **Backend** | Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Helmet, CORS, `express-rate-limit` |
| **Database** | MongoDB Atlas with Mongoose (strictly 2 collections: `users` and `posts`) |
| **Image Storage** | Cloudinary |
| **Deployment** | Frontend on Vercel, Backend on Render, Database on MongoDB Atlas |

---

## Architecture

```text
+-------------------+       HTTPS / REST JSON + FormData       +------------------------+
|  React + Vite UI  |  <------------------------------------>  |  Express.js REST API   |
|  (Vercel)         |      JWT (Cookie + Bearer Header)        |  (Render)              |
+-------------------+                                          +-----------+------------+
                                                                           |
                                                   +-----------------------+-----------------------+
                                                   |                                               |
                                                   v                                               v
                                       +-----------------------+                       +-----------------------+
                                       |  MongoDB Atlas        |                       |  Cloudinary           |
                                       |  Collections:         |                       |  Persistent Image     |
                                       |  - users              |                       |  Hosting (CDN URLs)   |
                                       |  - posts              |                       +-----------------------+
                                       +-----------------------+
```

---

## Folder Structure

```text
social-post-app/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── CommentSection.jsx
│   │   │   ├── CreatePost.jsx
│   │   │   ├── EmptyState.jsx
│   │   │   ├── LikeButton.jsx
│   │   │   ├── LoadingSpinner.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── PostCard.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── Sidebar.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── NotFound.jsx
│   │   │   ├── Profile.jsx
│   │   │   └── Signup.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── styles/
│   │   │   ├── auth.css
│   │   │   ├── components.css
│   │   │   ├── feed.css
│   │   │   ├── global.css
│   │   │   └── navbar.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── backend/
│   ├── config/
│   │   ├── cloudinary.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   └── postController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── uploadMiddleware.js
│   ├── models/
│   │   ├── Post.js
│   │   └── User.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   └── postRoutes.js
│   ├── tests/
│   │   └── runTests.js
│   ├── utils/
│   │   └── generateToken.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── .gitignore
└── README.md
```

---

## Database Schema

Only **two** MongoDB collections are used:

### 1. `users` Collection (`User` Model)
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `username` | `String` | Required, trimmed, 3–30 chars |
| `email` | `String` | Required, unique, lowercase, valid email regex |
| `password` | `String` | Required, min 6 chars, hashed with `bcryptjs`, `select: false` |
| `createdAt` | `Date` | Auto-generated timestamp |
| `updatedAt` | `Date` | Auto-generated timestamp |

### 2. `posts` Collection (`Post` Model)
| Field | Type | Constraints |
| :--- | :--- | :--- |
| `user` | `ObjectId` | Reference to `User`, required |
| `content` | `String` | Optional, trimmed, max 2000 chars |
| `image` | `String` | Optional, Cloudinary secure URL |
| `likes` | `Array` | Embedded subdocuments: `{ user: ObjectId, username: String }` |
| `comments` | `Array` | Embedded subdocuments: `{ _id: ObjectId, user: ObjectId, username: String, text: String, createdAt: Date }` |
| `createdAt` | `Date` | Auto-generated timestamp |
| `updatedAt` | `Date` | Auto-generated timestamp |

> **Validation rule:** A post must contain at least non-empty `content` OR an uploaded `image`.
> **Indexes:** `User` (`email` unique, `username`); `Post` (`{ createdAt: -1 }`, `{ user: 1, createdAt: -1 }`, `{ 'likes.user': 1 }`).

---

## API Documentation

Base URL: `/api`

### Health Check
- `GET /api/health` — Returns service uptime and status `{ success: true, status: "ok" }`.

### Authentication Endpoints
| Method | Endpoint | Access | Body / Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Public | `{ username, email, password, confirmPassword }` — Registers user & returns JWT |
| `POST` | `/api/auth/login` | Public | `{ email, password }` — Authenticates user & sets HttpOnly cookie + returns JWT |
| `POST` | `/api/auth/logout` | Public | Clears auth cookie |
| `GET` | `/api/auth/me` | Private | Returns authenticated user profile |

### Post Endpoints
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/posts` | Private | `multipart/form-data` (`content`, `image`) — Create text, image, or combined post |
| `GET` | `/api/posts` | Public | Query: `page` (default 1), `limit` (default 10), `search`, `userId` — Paginated feed newest-first |
| `GET` | `/api/posts/:id` | Public | Fetch single post by ID |
| `DELETE` | `/api/posts/:id` | Private | Delete own post (403 if not owner) |
| `POST` | `/api/posts/:id/like` | Private | Toggle like/unlike atomically without duplicates |
| `GET` | `/api/posts/:id/likes` | Public | Get usernames and user IDs who liked the post |
| `POST` | `/api/posts/:id/comment` | Private | `{ text }` — Add comment with authenticated user's ID and username |
| `DELETE` | `/api/posts/:id/comment/:commentId` | Private | Delete own comment (403 if not owner) |
| `GET` | `/api/posts/:id/comments` | Public | Get comments and commenter usernames |

---

## Prerequisites

- **Node.js** `>= 18.x` and **npm**
- **MongoDB Atlas** account (free M0 cluster)
- **Cloudinary** account (free tier)

---

## Installation & Environment Setup

### 1. Clone the repository
```bash
git clone <your-github-repo-url>
cd social-post-app
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
```
Fill in `backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>/social-post-app?retryWrites=true&w=majority
JWT_SECRET=your_long_random_jwt_secret_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### 3. Frontend Setup
```bash
cd ../frontend
npm install
cp .env.example .env
```
Fill in `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Running Locally

### Start Backend
```bash
cd backend
npm run dev
# Production: npm start
```

### Start Frontend
```bash
cd frontend
npm run dev
# Production build: npm run build
```

### Run Automated Backend Integration Tests
```bash
cd backend
npm test
```

---

## MongoDB Atlas Configuration

1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with read/write permissions.
3. Under **Network Access**, allow your IP (or `0.0.0.0/0` for Render deployments).
4. Copy the connection string (`Drivers -> Node.js`), replace `<username>` and `<password>`, and set it as `MONGO_URI` in `backend/.env`.

---

## Cloudinary Configuration

1. Sign in to [Cloudinary](https://cloudinary.com/).
2. Open the **Dashboard** and copy your **Cloud Name**, **API Key**, and **API Secret**.
3. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `backend/.env`.

---

## Deployment Instructions

### Backend Deployment (Render)
1. Push the repository to GitHub.
2. Create a new **Web Service** on [Render](https://render.com/) connected to your GitHub repo.
3. Set **Root Directory** to `backend`.
4. Set **Build Command** to `npm install`.
5. Set **Start Command** to `npm start`.
6. Set **Health Check Path** to `/api/health`.
7. Add environment variables: `PORT`, `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN=7d`, `CLIENT_URL=https://<your-vercel-domain>.vercel.app`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

### Frontend Deployment (Vercel)
1. Import the same GitHub repo on [Vercel](https://vercel.com/).
2. Set **Root Directory** to `frontend`.
3. Framework Preset: **Vite** (`Build Command: npm run build`, `Output Directory: dist`).
4. Add environment variable: `VITE_API_URL=https://<your-render-service>.onrender.com/api`.
5. Deploy! `frontend/vercel.json` is preconfigured for client-side React Router SPA rewrites.

---

## Screenshots

> Add screenshots of your deployed application here:
- Login & Signup Pages
- Social Feed (Light & Dark Mode)
- Post Creation with Image Preview
- Likes Modal & Comments Section
- Mobile Responsive View

---

## Live Application URLs

- **Frontend (Vercel):** `https://your-social-connect-app.vercel.app` *(placeholder — replace after deployment)*
- **Backend API (Render):** `https://your-social-connect-api.onrender.com` *(placeholder — replace after deployment)*
