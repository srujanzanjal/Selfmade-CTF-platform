# 🔐 Cipher Hunt - A Real-Time CTF Cryptography Challenge Platform

> A full-stack competitive cryptography challenge platform built with FastAPI and React. Solve cipher puzzles, climb the leaderboard, and unlock hidden meta-flags in real-time!

---

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Backend Setup](#backend-setup)
  - [Frontend Setup](#frontend-setup)
  - [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Challenge Types](#challenge-types)
- [Meta Puzzle System](#meta-puzzle-system)
- [Admin Panel](#admin-panel)
- [Performance Optimizations](#performance-optimizations)
- [Rate Limiting](#rate-limiting)
- [Architecture](#architecture)

---

## 🎯 Overview

**Cipher Hunt** is a competitive Capture The Flag (CTF) platform specifically designed for cryptography challenges. It's a real-time platform where teams compete to solve increasingly difficult cipher puzzles, earn points, and work together to unlock a hidden meta-puzzle.

The platform supports multiple difficulty levels, hint systems, leaderboard rankings, and real-time updates via WebSocket connections.

---

## ✨ Features

### Core Features
- 🔐 **Multiple Cipher Types**: Base64, ROT13, Hex, Vigenère, MD5 Hashing, Atbash, Whitespace encoding, and EXIF metadata
- 📊 **Real-Time Leaderboard**: Live leaderboard updates with rank tracking and score calculations
- 🎓 **Hint System**: Users can request hints with a 30% point penalty
- 🏆 **Bonus Points System**: First 3 solvers get 25% bonus on points
- 👥 **User Management**: Registration, authentication, and profile management
- 🔒 **JWT Authentication**: Secure token-based authentication
- 🛡️ **Admin Dashboard**: Full control over questions, users, and competition settings
- 🌐 **Real-Time Updates**: WebSocket support for live leaderboard and solve notifications
- 📱 **Responsive Design**: Beautiful UI built with React + Tailwind CSS
- 🚀 **Performance Optimized**: Caching, connection pooling, and query optimization for 40+ concurrent users

### Meta Puzzle System
- 🧩 **Progressive Fragment Collection**: Each solved challenge reveals a meta fragment
- 🎁 **Bonus Meta-Challenge**: Solve all questions to unlock the meta puzzle
- 🌟 **Extra Rewards**: Complete the meta puzzle for 50 bonus points

### Security Features
- ✅ Password hashing with bcrypt
- 🔐 JWT-based session management
- 📋 CORS configuration for cross-origin requests
- 🚫 User blocking/suspension capabilities
- 💾 Admin-only operations

---

## 🛠️ Tech Stack

### Backend
| Technology | Purpose |
|-----------|---------|
| **FastAPI** | Modern async web framework for Python |
| **SQLAlchemy** | ORM for database operations |
| **PyMySQL** | MySQL database driver |
| **Uvicorn** | ASGI server |
| **Python-Jose** | JWT token handling |
| **Bcrypt** | Password hashing |
| **Pydantic** | Data validation |
| **WebSockets** | Real-time updates |

### Frontend
| Technology | Purpose |
|-----------|---------|
| **React 18** | UI library |
| **TypeScript** | Type-safe JavaScript |
| **Vite** | Build tool and dev server |
| **React Router** | Client-side routing |
| **Tailwind CSS** | Utility-first styling |
| **Radix UI** | Unstyled, accessible components |
| **Framer Motion** | Smooth animations |
| **React Hook Form** | Form state management |

### Database
| Component | Details |
|-----------|---------|
| **Database** | MySQL 8.0 |
| **Host** | Aiven MySQL (configurable) |
| **Connection Pool** | QueuePool with 15 connections + 20 overflow |
| **Charset** | UTF-8 MB4 |

---

## 📁 Project Structure

```
Round 2/
├── DC_backend/                    # FastAPI Backend
│   ├── main.py                   # FastAPI app initialization & lifespan
│   ├── models.py                 # SQLAlchemy ORM models
│   ├── schemas.py                # Pydantic validation schemas
│   ├── database.py               # Database configuration
│   ├── auth.py                   # JWT authentication & authorization
│   ├── rate_limiter.py           # Rate limiting middleware
│   ├── websocket.py              # WebSocket connection management
│   ├── health.py                 # Health check endpoints
│   ├── requirements.txt          # Python dependencies
│   ├── routers/                  # API route handlers
│   │   ├── auth.py              # Authentication endpoints (login, register)
│   │   ├── users.py             # User profile & statistics
│   │   ├── questions.py         # Question retrieval & answer submission
│   │   ├── leaderboard.py       # Leaderboard rankings
│   │   ├── meta.py              # Meta puzzle logic
│   │   └── admin.py             # Admin operations
│   └── __pycache__/             # Python cache
│
├── DC_frontend/                   # React Frontend
│   ├── src/
│   │   ├── App.tsx              # Main app component & routing
│   │   ├── main.tsx             # React entry point
│   │   ├── index.css            # Global styles
│   │   ├── api/
│   │   │   └── api.ts           # API client with caching
│   │   ├── components/          # Reusable React components
│   │   │   ├── Navbar.tsx
│   │   │   ├── QuestionCard.tsx
│   │   │   ├── QuestionModal.tsx
│   │   │   ├── LeaderboardTable.tsx
│   │   │   ├── MetaPuzzle.tsx
│   │   │   ├── Timer.tsx
│   │   │   ├── ProtectedRoute.tsx
│   │   │   └── ui/              # Shadcn UI components
│   │   ├── pages/               # Page-level components
│   │   │   ├── Login.tsx
│   │   │   ├── Register.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Leaderboard.tsx
│   │   │   ├── Profile.tsx
│   │   │   └── Admin.tsx
│   │   ├── contexts/
│   │   │   └── AuthContext.tsx  # Global authentication state
│   │   ├── hooks/               # Custom React hooks
│   │   └── lib/
│   │       └── utils.ts         # Utility functions
│   ├── vite.config.ts           # Vite configuration
│   ├── tailwind.config.js       # Tailwind CSS config
│   ├── tsconfig.json            # TypeScript configuration
│   └── package.json             # NPM dependencies
│
└── dump.sql                       # Database schema export
```

---

## 🗄️ Database Schema

### Core Tables

#### `dc_users`
Stores user account information.
```sql
- id (INT, PK)
- username (VARCHAR 50, UNIQUE)
- password (VARCHAR 255)
- score (INT, default 0)
- is_admin (BOOLEAN, default 0)
- is_blocked (BOOLEAN, default 0)
- created_at (TIMESTAMP)
```

#### `dc_questions`
Stores cryptography challenges.
```sql
- id (INT, PK)
- title (VARCHAR 100)
- description (TEXT)
- cipher_text (TEXT)
- answer (VARCHAR 255)
- difficulty (ENUM: easy, medium, hard)
- points (INT)
- hint (TEXT)
- meta_fragment (TEXT)           -- Fragment revealed when solved
- meta_position (INT)             -- Position in meta flag
- created_at (TIMESTAMP)
```

#### `dc_solves`
Tracks question attempts and solutions.
```sql
- id (INT, PK)
- user_id (INT, FK → dc_users)
- question_id (INT, FK → dc_questions)
- is_correct (BOOLEAN)
- used_hint (BOOLEAN, default 0)
- timestamp (TIMESTAMP)
```

#### `dc_meta`
Meta puzzle configuration.
```sql
- id (INT, PK)
- answer (VARCHAR 255)
- bonus_points (INT, default 50)
- is_active (BOOLEAN, default 1)
- required_count (INT)            -- Min questions to solve for meta
- created_at (TIMESTAMP)
```

#### `dc_meta_submissions`
Tracks meta puzzle attempts.
```sql
- id (INT, PK)
- user_id (INT, FK → dc_users)
- submission (VARCHAR 255)
- is_correct (BOOLEAN)
- awarded_points (INT, default 0)
- timestamp (TIMESTAMP)
- UNIQUE(user_id, is_correct)     -- One correct submission per user
```

#### `dc_competition`
Competition status and timing.
```sql
- id (INT, PK)
- is_active (BOOLEAN)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.8+** (for backend)
- **Node.js 16+** & **npm** (for frontend)
- **MySQL 8.0+** (hosted or local)
- **Git**

### Backend Setup

1. **Navigate to backend directory**
   ```bash
   cd DC_backend
   ```

2. **Create and activate a Python virtual environment**
   ```bash
   python3 -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Create `.env` file** with configuration:
   ```env
   # Database Configuration
   DB_HOST=your_mysql_host
   DB_PORT=3306
   DB_NAME=r2
   DB_USER=your_db_user
   DB_PASSWORD=your_db_password

   # JWT Configuration
   JWT_SECRET_KEY=your-super-secret-jwt-key-change-this-in-production
   JWT_ALGORITHM=HS256
   JWT_EXPIRE_MINUTES=1440

   # CORS Configuration
   CORS_ORIGINS=http://localhost:3000,http://localhost:5173

   # API Configuration
   API_BASE_URL=http://localhost:8000
   ```

5. **Initialize the database**
   ```bash
   # Import the SQL dump
   mysql -h your_mysql_host -u your_db_user -p r2 < ../dump.sql
   ```

6. **Run the backend server**
   ```bash
   python run.py
   # or
   uvicorn main:app --reload --host 0.0.0.0 --port 8000
   ```

   Backend will be available at: `http://localhost:8000`

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd DC_frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Create `.env.local` file**
   ```env
   VITE_API_BASE_URL=http://localhost:8000
   VITE_ADMIN_IP=localhost
   ```

4. **Run the development server**
   ```bash
   npm run dev
   ```

   Frontend will be available at: `http://localhost:5173`

5. **Build for production**
   ```bash
   npm run build
   npm run preview
   ```

### Running the Application

**Option 1: Local Development (Recommended)**
```bash
# Terminal 1 - Backend
cd DC_backend
source venv/bin/activate
python run.py

# Terminal 2 - Frontend
cd DC_frontend
npm run dev
```

**Option 2: Docker Deployment** (if Dockerfile exists)
```bash
docker build -t cipher-hunt-backend ./DC_backend
docker build -t cipher-hunt-frontend ./DC_frontend

docker run -p 8000:8000 cipher-hunt-backend
docker run -p 3000:3000 cipher-hunt-frontend
```

---

## 📚 API Documentation

### Base URL
```
http://localhost:8000
```

### Authentication
All endpoints except `/auth/*` require a Bearer token:
```
Authorization: Bearer <your_jwt_token>
```

### Auth Endpoints

#### Register
```http
POST /auth/register
Content-Type: application/json

{
  "username": "player1",
  "password": "securepass123"
}
```

#### Login
```http
POST /auth/login
Content-Type: application/json

{
  "username": "player1",
  "password": "securepass123"
}

Response:
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": 1,
    "username": "player1",
    "score": 150,
    "solves": 5,
    "role": "user"
  }
}
```

### Questions Endpoints

#### Get All Questions
```http
GET /questions
Authorization: Bearer <token>

Response:
[
  {
    "id": 1,
    "title": "The Classic",
    "difficulty": "easy",
    "description": "The enemy intercepted a short message...",
    "cipherText": "djNSeV9FYSR5",
    "points": 10,
    "solved": false,
    "meta_fragment": "f"
  },
  ...
]
```

#### Submit Answer
```http
POST /questions/{question_id}/answer
Authorization: Bearer <token>
Content-Type: application/json

{
  "answer": "v3Ry_Ea$y"
}

Response:
{
  "correct": true,
  "awarded": 10,
  "total_score": 160,
  "meta_fragment": "f",
  "first_solver_bonus": 0
}
```

#### Get Hint
```http
GET /questions/{question_id}/hint
Authorization: Bearer <token>

Response:
{
  "hint": "Used to transmit binary data over text channels..."
}
```

### Leaderboard Endpoints

#### Get Leaderboard
```http
GET /leaderboard
Authorization: Bearer <token>

Response:
[
  {
    "rank": 1,
    "username": "player1",
    "score": 250,
    "solves": 8,
    "time": "2025-10-10T09:15:30Z"
  },
  ...
]
```

### Meta Puzzle Endpoints

#### Get Meta Status
```http
GET /meta
Authorization: Bearer <token>

Response:
{
  "required_count": 10,
  "collected_count": 7,
  "fragments": [
    {
      "position": 1,
      "fragment": "f",
      "question_id": 1
    },
    ...
  ],
  "unlocked": false,
  "awarded": false
}
```

#### Submit Meta Answer
```http
POST /meta/submit
Authorization: Bearer <token>
Content-Type: application/json

{
  "submission": "flag{META_SOLVED}"
}

Response:
{
  "correct": true,
  "awarded": 50,
  "total_score": 300
}
```

### User Endpoints

#### Get Current User
```http
GET /users/me
Authorization: Bearer <token>

Response:
{
  "id": 1,
  "username": "player1",
  "score": 300,
  "solves": 10,
  "role": "user",
  "solvedQuestions": [1, 2, 3, 4, 5, 7, 9, 10, ...]
}
```

### Health Check
```http
GET /health

Response:
{
  "status": "healthy"
}
```

### Admin Endpoints (Admin-only)

#### List All Questions
```http
GET /admin/questions
Authorization: Bearer <admin_token>
```

#### Create Question
```http
POST /admin/questions
Authorization: Bearer <admin_token>
Content-Type: application/json

{
  "title": "New Challenge",
  "description": "Challenge description...",
  "cipher_text": "encrypted_text",
  "answer": "correct_answer",
  "difficulty": "medium",
  "points": 20,
  "hint": "Optional hint",
  "meta_fragment": "A",
  "meta_position": 1
}
```

#### Update Question
```http
PUT /admin/questions/{question_id}
Authorization: Bearer <admin_token>
```

#### Delete Question
```http
DELETE /admin/questions/{question_id}
Authorization: Bearer <admin_token>
```

#### List All Users
```http
GET /admin/users
Authorization: Bearer <admin_token>
```

#### Block User
```http
POST /admin/users/{user_id}/block
Authorization: Bearer <admin_token>
```

#### Toggle Admin Status
```http
POST /admin/users/{user_id}/admin
Authorization: Bearer <admin_token>
```

---

## 🔍 Challenge Types

The platform includes 10 built-in cryptography challenges of varying difficulty:

### Easy (10 points each)
1. **The Classic** - Base64 decoding
2. **Simple Shift** - ROT13 cipher
3. **Pairs of Numbers** - Hexadecimal encoding

### Medium (20 points each)
4. **Double Trouble** - ROT13 + Base64 layers
5. **Hash Clash** - MD5 hash reversal
6. **Emoji Speak** - Binary emoji encoding
7. **Key to the Lock** - Vigenère cipher with key "LOCK"

### Hard (40 points each)
8. **Hidden in Whitespace** - Whitespace encoding (requires external file)
9. **Metadata Matters** - EXIF metadata extraction
10. **Final Lock** - Atbash cipher

Each challenge:
- ✅ Has a unique cipher type
- 💡 Includes helpful hints (30% point penalty)
- 🎁 Reveals a meta fragment when solved
- 🏆 Gives bonus points to first 3 solvers

---

## 🧩 Meta Puzzle System

### How It Works
1. **Fragment Collection**: Each solved question reveals one character of the meta flag
2. **Progressive Unlock**: Meta puzzle becomes visible once all questions are solved
3. **Final Challenge**: Submit the complete meta flag to earn 50 bonus points

### Scoring
- Base question points (up to 40)
- Hint penalty: -30% if hint used
- First solver bonus: +25% (first 3 solvers only)
- Meta bonus: 50 extra points

### Example
```
Questions solved: 10/10
Fragments collected: flag{META_
Complete meta puzzle: flag{META_SOLVED}
Total meta bonus: 50 points
```

---

## 🛠️ Admin Panel

The admin dashboard provides complete control over the competition:

### Admin Capabilities
- ✏️ **Manage Questions**: Create, read, update, delete challenges
- 👥 **Manage Users**: View profiles, block/unblock, toggle admin status
- 📊 **View Statistics**: Leaderboard, solve attempts, meta progress
- ⚙️ **Configure Meta**: Set meta puzzle answer, bonus points, requirements
- 🎮 **Control Competition**: Enable/disable competition mode

### Admin Login
1. Use admin credentials (set in database)
2. Navigate to `/admin` route
3. Access all admin functions

---

## ⚡ Performance Optimizations

The platform is optimized for 40+ concurrent users:

### Database Optimizations
- **Connection Pooling**: 15 base connections + 20 overflow
- **Query Caching**: 5-minute cache for questions, 10-second cache for leaderboard
- **Optimized Queries**: Single ultra-optimized queries with JOINs instead of N+1
- **Indexes**: Strategic indexing on frequently queried columns
- **Connection Reuse**: Pool recycling every 15 minutes

### Frontend Optimizations
- **API Response Caching**: 30-second cache for questions, leaderboard
- **Request Deduplication**: Prevents duplicate concurrent requests
- **Lazy Loading**: Components load on-demand
- **Code Splitting**: Automatic with Vite

### API Optimizations
- **Raw SQL**: Ultra-optimized queries for leaderboard calculations
- **WebSocket Pooling**: Efficient connection management
- **Async Processing**: FastAPI async handlers for I/O-bound operations
- **Compression**: CORS-enabled for optimized data transfer

---

## 🚫 Rate Limiting

Rate limits protect the platform from abuse:

| Endpoint | Limit | Window |
|----------|-------|--------|
| `/leaderboard` | 15 requests | 60 seconds |
| `/questions` | 30 requests | 60 seconds |
| `/users/me` | 50 requests | 60 seconds |
| `/auth/login` | 10 requests | 60 seconds |
| `/auth/register` | 5 requests | 60 seconds |
| Default | 80 requests | 60 seconds |

**Response on Rate Limit**
```json
HTTP 429
{
  "error": "Rate limit exceeded",
  "retry_after": 45,
  "message": "Too many requests. Try again in 45 seconds."
}
```

---

## 🏗️ Architecture

### High-Level Architecture
```
┌─────────────────────────────────────────────────────────────┐
│                      Frontend (React + TS)                   │
│                  Vite | Tailwind | Radix UI                  │
│                                                               │
│  Login → Register → Dashboard → Questions → Leaderboard     │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP/WebSocket
                           ↓
┌──────────────────────────────────────────────────────────────┐
│                   Backend (FastAPI/Python)                    │
│                  Uvicorn | SQLAlchemy | PyJWT                │
│                                                               │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────────┐  │
│  │   Auth      │  │   Questions  │  │   Leaderboard      │  │
│  │ JWT + Bcrypt│  │  Caching 5min│  │  Caching 10sec     │  │
│  └─────────────┘  └──────────────┘  └────────────────────┘  │
│                                                               │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────────────┐  │
│  │   Meta      │  │   Admin      │  │   WebSocket        │  │
│  │ Fragments   │  │   CRUD Ops   │  │   Real-time Events │  │
│  └─────────────┘  └──────────────┘  └────────────────────┘  │
│                                                               │
│         Rate Limiter | CORS | Error Handling                │
└──────────────────────────┬──────────────────────────────────┘
                           │ SQL/TCP
                           ↓
┌──────────────────────────────────────────────────────────────┐
│                  MySQL Database (Aiven)                       │
│                                                               │
│  Users | Questions | Solves | Meta | MetaSubmissions        │
│  Connection Pool: 15 + 20 overflow | UTF-8MB4               │
│                                                               │
└──────────────────────────────────────────────────────────────┘
```

### Request Flow
```
Client Request
    ↓
Frontend Router (React Router)
    ↓
API Client (with cache checking)
    ↓
FastAPI Endpoint
    ↓
Authentication (JWT)
    ↓
Rate Limiting Check
    ↓
Business Logic
    ↓
Database Query (Optimized SQLAlchemy)
    ↓
Response ← Cache (if applicable)
    ↓
Client Response
```

---

## 🔐 Security Considerations

### Implemented Security
✅ JWT token-based authentication  
✅ Bcrypt password hashing  
✅ CORS configuration  
✅ SQL injection prevention (SQLAlchemy ORM)  
✅ XSS protection (React auto-escaping)  
✅ Rate limiting  
✅ User blocking capability  
✅ Admin-only operations  

### Recommendations
- 🔒 Use HTTPS in production
- 🔑 Rotate JWT_SECRET_KEY regularly
- 🚨 Set strong DB passwords
- 📋 Enable database backups
- 🛡️ Monitor rate limit violations
- 🔍 Log all admin operations

---

## 📝 Environment Variables Reference

### Backend (.env)
```env
# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=r2
DB_USER=root
DB_PASSWORD=password

# JWT
JWT_SECRET_KEY=your-secret-key-here
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=1440

# CORS
CORS_ORIGINS=http://localhost:3000,http://localhost:5173

# Server
API_BASE_URL=http://localhost:8000
```

### Frontend (.env.local)
```env
VITE_API_BASE_URL=http://localhost:8000
VITE_ADMIN_IP=localhost
```

---

## 🤝 Contributing

To add new challenges or features:

1. **New Questions**: Add to database via admin panel or SQL
2. **New Endpoints**: Add router in `/routers/` directory
3. **Frontend Updates**: Update components in `/src/components/`
4. **Database Changes**: Update models and migrations

---

## 📄 License

This project is provided as-is for educational purposes.

---

## 🆘 Troubleshooting

### Backend Won't Connect to Database
- Check MySQL service is running
- Verify credentials in `.env`
- Check firewall/network connectivity
- Confirm database exists: `CREATE DATABASE r2;`

### Frontend Can't Connect to Backend
- Verify backend is running on port 8000
- Check CORS_ORIGINS in backend .env
- Verify VITE_API_BASE_URL in frontend .env.local
- Check browser console for errors

### Rate Limiting Issues
- Check client IP (may be different behind reverse proxy)
- Configure X-Forwarded-For header if behind load balancer
- Increase rate limits in `/DC_backend/rate_limiter.py` if needed

### WebSocket Connection Failed
- Enable WebSocket proxy in nginx/apache if behind reverse proxy
- Check firewall allows WebSocket upgrade
- Verify /ws/leaderboard endpoint is accessible

### Database Connection Pool Exhausted
- Increase pool_size in database.py
- Check for connection leaks in application code
- Monitor active connections: `SHOW PROCESSLIST;`

---

## 📊 Database Statistics

Current challenge set includes:
- **Total Questions**: 10
- **Easy**: 3 (30 points total)
- **Medium**: 4 (80 points total)
- **Hard**: 3 (120 points total)
- **Max Score**: 230 points (without bonuses)

---

## 🎉 Getting Started for Competition

1. **For Participants**:
   - Register at `/register`
   - Login to dashboard
   - Solve challenges to earn points
   - Climb the leaderboard
   - Attempt meta puzzle when unlocked

2. **For Admins**:
   - Login with admin account
   - Navigate to `/admin`
   - Monitor competition progress
   - Manage users/questions as needed

---

**Happy hacking! 🚀 May the best cryptographer win! 🏆**
