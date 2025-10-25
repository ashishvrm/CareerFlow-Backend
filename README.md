# 🔧 Careerflow Auto-Apply - Backend API

<div align="center">

**Intelligent job application automation backend powered by Google Gemini AI and Firebase**

[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.18-blue.svg)](https://expressjs.com/)
[![Firebase](https://img.shields.io/badge/Firebase%20Admin-12.0-orange.svg)](https://firebase.google.com/)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-AI-blue.svg)](https://ai.google.dev/)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [Running the Server](#-running-the-server)
- [API Documentation](#-api-documentation)
- [Project Structure](#-project-structure)
- [Security](#-security)
- [Troubleshooting](#-troubleshooting)

---

## 🎯 Overview

The Careerflow Auto-Apply Backend is a RESTful API service that:

- **Authenticates users** via Firebase Authentication
- **Manages user profiles** with comprehensive career information
- **Processes job applications** with AI-powered matching
- **Generates AI evaluations** using Google Gemini for each application
- **Provides real-time status updates** on application progress
- **Handles offline mode** with mock database fallback when Firebase is unavailable

---

## ✨ Features

### 1. **User Profile Management**
- Create and update comprehensive user profiles
- Store professional information, skills, and career goals
- Profile persistence with localStorage fallback
- Multi-step profile completion tracking

### 2. **AI-Powered Job Matching**
- Google Gemini AI integration for intelligent job scoring (0-100)
- Match candidate profiles against job descriptions
- Generate specific skill gap analysis
- Provide actionable improvement recommendations

### 3. **Auto-Apply Workflow**
- Automated job application submission
- Multi-stage processing: pending → scoring → generating → applying → success/failure
- Background job processing with status tracking
- Transaction-based counter updates

### 4. **Job Preferences**
- Store user job search criteria
- Filter by keywords, locations, salary expectations
- Role tags and preferences persistence

### 5. **Application Status Tracking**
- Real-time application status updates
- Detailed run history with timestamps
- Success/failure metrics and reporting
- AI-generated summaries for each application

### 6. **Resilient Architecture**
- Offline mode with mock database fallback
- Firebase quota exhaustion handling
- Graceful error recovery
- Comprehensive logging with Pino

---

## 🛠️ Tech Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Runtime** | Node.js 18+ | JavaScript runtime environment |
| **Framework** | Express 4.18 | RESTful API server framework |
| **Database** | Firebase Firestore | NoSQL cloud database with real-time sync |
| **Authentication** | Firebase Admin SDK | Server-side user authentication |
| **AI Service** | Google Gemini AI | Job matching and evaluation generation |
| **Environment** | dotenv | Environment variable management |
| **Logging** | Pino | High-performance JSON logging |
| **CORS** | cors | Cross-origin resource sharing |

---

## 📦 Prerequisites

Before you begin, ensure you have:

- **Node.js**: Version 18.x or higher ([Download](https://nodejs.org/))
- **npm**: Version 9.x or higher (comes with Node.js)
- **Firebase Project**: With Firestore and Authentication enabled ([Create one](https://console.firebase.google.com/))
- **Google Gemini API Key**: For AI-powered features ([Get key](https://makersuite.google.com/app/apikey))
- **Firebase Service Account**: JSON key file for server authentication

---

## 🚀 Installation

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd Careerflow-auto-apply/careerflow-auto-apply-backend
```

### Step 2: Install Dependencies

```bash
npm install
```

This installs:
- Express and middleware (cors, body-parser)
- Firebase Admin SDK
- Google Generative AI SDK
- Dotenv for environment variables
- Pino for logging
- Nanoid for ID generation

---

## ⚙️ Configuration

### Step 1: Firebase Service Account Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project → Project Settings → Service Accounts
3. Click **"Generate New Private Key"**
4. Save the JSON file as `careerflowSerKey.json` in the backend directory
5. **IMPORTANT**: Add this file to `.gitignore` (already done)

### Step 2: Enable Firebase Services

1. **Firestore Database**:
   - Go to Firestore Database → Create Database
   - Start in test mode (for development)
   - Choose a location

2. **Authentication**:
   - Go to Authentication → Get Started
   - Enable Email/Password sign-in method

### Step 3: Get Google Gemini API Key

1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Click **"Create API Key"**
3. Copy the generated key

### Step 4: Configure Environment Variables

Copy the example file and update with your credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```bash
# Firebase Configuration
GOOGLE_APPLICATION_CREDENTIALS=./careerflowSerKey.json
FIREBASE_AUTH_REQUIRED=true

# API Configuration
PORT=4000

# AI Service Configuration
GEMINI_API_KEY=your_actual_gemini_api_key_here

# Development Settings
NODE_ENV=development
```

**Environment Variables Explained:**

| Variable | Required | Description |
|----------|----------|-------------|
| `GOOGLE_APPLICATION_CREDENTIALS` | ✅ Yes | Path to Firebase service account JSON file |
| `FIREBASE_AUTH_REQUIRED` | ✅ Yes | Set to `true` for authentication enforcement |
| `PORT` | ❌ No | Server port (default: 4000) |
| `GEMINI_API_KEY` | ⚠️ Recommended | Google Gemini API key for AI features |
| `NODE_ENV` | ❌ No | Environment mode (development/production) |

---

## 🏃‍♂️ Running the Server

### Development Mode

Start the server:

```bash
node index.js
```

Server will start on `http://localhost:4000`

**Console output:**
```json
{
  "level": 30,
  "time": 1234567890,
  "name": "careerflow-backend",
  "msg": "API listening on http://localhost:4000"
}
```

### Offline Mode (Mock Database)

If Firebase credentials are missing, the server automatically runs in offline mode with a mock database:

```bash
# Remove Firebase key temporarily
mv careerflowSerKey.json careerflowSerKey.json.bak

# Start server
node index.js

# Output: "Firebase initialization failed, running in offline mode"
```

### Health Check

Verify the server is running:

```bash
curl http://localhost:4000/health
# Response: {"ok":true}
```

---

## 📚 API Documentation

### Base URL
```
http://localhost:4000
```

### Authentication

All endpoints (except `/health`) require Firebase ID token in the Authorization header:

```bash
Authorization: Bearer <firebase-id-token>
```

---

### Endpoints

#### 1. Health Check
```http
GET /health
```

**Response:**
```json
{
  "ok": true
}
```

---

#### 2. Create/Update Profile
```http
POST /profile
Content-Type: application/json
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "location": "San Francisco, CA",
  "professionalTitle": "Senior Software Engineer",
  "yearsExperience": 5,
  "currentSkills": "React, Node.js, TypeScript",
  "targetRole": "Full Stack Developer",
  "linkedIn": "https://linkedin.com/in/johndoe",
  "portfolio": "https://johndoe.dev",
  "workAuthorization": "Authorized to work in US",
  "targetIndustries": "Tech, SaaS",
  "targetCompanies": "Google, Microsoft",
  "cultureFit": "Innovation-driven, remote-friendly",
  "isComplete": true
}
```

**Response:**
```json
{
  "message": "Profile saved successfully"
}
```

---

#### 3. Get Profile
```http
GET /profile/:userId
Authorization: Bearer <token>
```

**Response:**
```json
{
  "fullName": "John Doe",
  "email": "john@example.com",
  "isComplete": true,
  ...
}
```

---

#### 4. Save Job Preferences
```http
POST /preferences
Content-Type: application/json
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "userId": "user123",
  "keywords": "React, TypeScript, Remote",
  "locations": "San Francisco, Remote",
  "minSalary": 120000,
  "roleTags": "Senior, Full-time"
}
```

**Response:**
```json
{
  "message": "Preferences saved"
}
```

---

#### 5. Get Preferences
```http
GET /preferences/:userId
Authorization: Bearer <token>
```

**Response:**
```json
{
  "keywords": "React, TypeScript, Remote",
  "locations": "San Francisco, Remote",
  "minSalary": 120000,
  "roleTags": "Senior, Full-time"
}
```

---

#### 6. Start Auto-Apply Run
```http
POST /runs/:userId
Authorization: Bearer <token>
```

**Response:**
```json
{
  "runId": "run_1234567890_abc123"
}
```

Triggers background job processing.

---

#### 7. Get Run Status
```http
GET /runs/:userId/status?runId=<optional>
Authorization: Bearer <token>
```

**Response:**
```json
{
  "run": {
    "runId": "run_1234567890_abc123",
    "userId": "user123",
    "status": "done",
    "started_at": 1234567890000,
    "ended_at": 1234567900000,
    "counts": {
      "total": 5,
      "success": 4,
      "failed": 1
    }
  },
  "applications": [
    {
      "jobId": "job1",
      "title": "Senior React Developer",
      "company": "Tech Corp",
      "status": "success",
      "match_score": 85,
      "summary": "✨ Excellent match! Your profile strongly aligns...",
      "updatedAt": 1234567895000,
      "error": null
    }
  ]
}
```

---

## 📁 Project Structure

```
careerflow-auto-apply-backend/
├── .env                      # Environment variables (DO NOT COMMIT)
├── .env.example              # Environment template (safe to commit)
├── .gitignore                # Git ignore rules
├── package.json              # Dependencies and scripts
├── index.js                  # Main Express server
├── firebase.js               # Firebase Admin & mock database
├── worker.js                 # Auto-apply job processing logic
├── aiService.js              # Google Gemini AI integration
├── mockJobs.js               # Sample job data for testing
├── careerflowSerKey.json     # Firebase service account (DO NOT COMMIT)
└── README.md                 # This file
```

---

## 🔒 Security

### Protected Files (Never Commit These)

✅ **Already in `.gitignore`:**
- `.env` - Environment variables
- `careerflowSerKey.json` - Firebase service account key
- `node_modules/` - Dependencies

### Security Best Practices

1. **Firebase Security Rules**: Configure Firestore security rules in Firebase Console
2. **API Key Rotation**: Regularly rotate Gemini API keys
3. **HTTPS Only**: Use HTTPS in production (never HTTP)
4. **CORS Configuration**: Restrict origins in production
5. **Token Validation**: All endpoints verify Firebase ID tokens
6. **Rate Limiting**: Consider adding rate limiting for production

### Checking for Exposed Secrets

```bash
# Verify .env is not tracked by Git
git ls-files | grep .env

# Should return nothing. If it returns .env, run:
git rm --cached .env
git commit -m "Remove .env from tracking"
```

---

## 🐛 Troubleshooting

### Issue: "Firebase initialization failed"

**Cause**: Missing or invalid Firebase service account file

**Solution**:
```bash
# Verify file exists
ls -la careerflowSerKey.json

# Check .env points to correct path
cat .env | grep GOOGLE_APPLICATION_CREDENTIALS

# Re-download from Firebase Console if needed
```

---

### Issue: "Gemini API calls failing"

**Cause**: Invalid or missing GEMINI_API_KEY

**Solution**:
```bash
# Check if key is set
echo $GEMINI_API_KEY

# Update .env with valid key from
# https://makersuite.google.com/app/apikey
```

Server will fallback to heuristic scoring if Gemini fails.

---

### Issue: "Port 4000 already in use"

**Solution**:
```bash
# Find and kill process on port 4000
lsof -ti:4000 | xargs kill -9

# Or change port in .env
PORT=5000
```

---

### Issue: "401 Unauthorized errors"

**Cause**: Invalid or expired Firebase ID token

**Solution**:
```bash
# Frontend needs to refresh token
# Check FIREBASE_AUTH_REQUIRED in .env
# Set to false for testing without auth (not recommended for production)
```

---

### Issue: "Firestore quota exceeded"

**Solution**:
- Server automatically switches to mock database
- Upgrade to Firebase Blaze plan for production
- Monitor quota usage in Firebase Console

---

## 📈 Monitoring & Logs

### Viewing Logs

```bash
# View logs in real-time
node index.js | pino-pretty

# Or use tail
tail -f logs/app.log
```

### Log Levels

- `info`: Normal operations
- `warn`: Warnings and fallbacks
- `error`: Errors requiring attention

---

## 🚀 Production Deployment

### Prepare for Production

1. **Set Environment Variables**:
```bash
NODE_ENV=production
FIREBASE_AUTH_REQUIRED=true
```

2. **Add Rate Limiting**:
```bash
npm install express-rate-limit
```

3. **Enable HTTPS**: Use reverse proxy (nginx) or deploy to cloud platform

4. **Configure CORS**: Restrict to your frontend domain

5. **Use Process Manager**:
```bash
npm install -g pm2
pm2 start index.js --name careerflow-backend
```

---

## 📄 License

This project is proprietary software. All rights reserved.

---

<div align="center">

**Built with ❤️ by the Careerflow Team**

</div>
