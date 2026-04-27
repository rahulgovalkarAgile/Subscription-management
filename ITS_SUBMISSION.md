# ITS Submission Package - SaaS Subscription Tracker

This document provides instructions for the ITS team to deploy and run the SaaS Subscription Tracker application.

## 1. Project Overview
The application is a unified full-stack solution. The Node.js backend handles both the API logic and serves the compiled frontend assets.

## 2. Prerequisites
- **Node.js**: v18 or higher
- **PostgreSQL**: v14 or higher
- **Prisma**: Database ORM (installed via npm)

## 3. Deployment Steps

### A. Environment Configuration
Create a `.env` file in the root directory with the following variables:
```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public"
JWT_SECRET="generate-a-secure-random-string-here"
PORT=3001
```

### B. Database Setup
Run the following commands to initialize the database schema:
```bash
npm install
npx prisma generate
npx prisma db push
```

### C. Start the Application
To start the production server:
```bash
npm start
```
The application will be accessible at `http://localhost:3001`.

## 4. Package Contents (What to include in the ZIP)
When submitting to ITS, please include the following files and folders:

| Item | Description |
| :--- | :--- |
| `dist/` | **CRITICAL**: Compiled frontend assets (HTML, JS, CSS) |
| `server/` | Backend API logic and static file server |
| `prisma/` | Database schema definition (`schema.prisma`) |
| `package.json` | Project dependencies and scripts |
| `package-lock.json` | Locked dependency versions |
| `.env.example` | Template for environment variables |

**Note**: Do **NOT** include the `node_modules/` folder in the ZIP file. The ITS team should run `npm install` on their end.

## 5. Architecture Notes
- The server uses **Express.js**.
- The database is managed via **Prisma ORM**.
- The frontend is a Single Page Application (SPA) built with **Vite**.
- Static assets are served from the `dist/` directory by the Express server.
