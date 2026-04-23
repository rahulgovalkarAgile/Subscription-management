# 🚀 SaaS Subscription & License Tracker

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D%2018.0.0-brightgreen)](https://nodejs.org/)
[![Prisma](https://img.shields.io/badge/ORM-Prisma-2D3748?logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-336791?logo=postgresql)](https://www.postgresql.org/)

A high-performance, locally-hosted dashboard to manage your organization's SaaS inventory, track subscription costs, and monitor employee license assignments.

---

## 📸 Overview

> [!TIP]
> This project has been migrated from a Firebase architecture to a **100% local PostgreSQL backend**, ensuring total data privacy and low-latency performance.

<div align="center">
  <img src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" alt="Dashboard Banner" width="100%">
</div>

---

## ✨ Key Features

- 👤 **Local Authentication:** Secure JWT-based login and registration system.
- 🔒 **Data Isolation:** Multi-tenant architecture ensuring users only see their own data.
- 📊 **Dynamic Dashboard:** Real-time metrics for total spend, active users, and tool utilization.
- 🏢 **Employee Management:** Track which tools are assigned to which team members.
- 🛠️ **Subscription Catalog:** Centralized list of all software tools with billing cycles and costs.
- 📅 **Renewal Alerts:** Automated alerts for subscriptions expiring in the next 60 days.
- 📥 **Bulk Import:** Quickly add employees via CSV-formatted text.
- 📤 **Data Export:** Export your data to CSV for external reporting.

---

## 🛠️ Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | Vanilla JS, HTML5, CSS3, Chart.js, Vite |
| **Backend** | Node.js, Express.js |
| **Database** | PostgreSQL |
| **ORM** | Prisma v6.19.3 |
| **Auth** | JWT (JSON Web Tokens), Bcrypt.js |

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js** (v18+)
- **PostgreSQL** (Running on localhost:5432)

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/rahulgoprocentris/Procentris-Subscription-management.git

# Navigate to the project
cd Procentris-Subscription-management/Procentris-Subscription-management

# Install dependencies
npm install
```

### 3. Environment Setup
Create a `.env` file in the root directory:
```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/saas_tracker?schema=public"
JWT_SECRET="your-super-secret-key"
PORT=3001
```

### 4. Database Initialization
```bash
# Generate Prisma Client & Run Migrations
npx prisma migrate dev --name init

# Seed Sample Data (Optional)
node prisma/seed.js
```

### 5. Launch
Simply run the automation script:
```powershell
./start-app.bat
```
*This will install dependencies, generate the Prisma client, start the backend/frontend concurrently, and open the app in your browser.*

---

## 📈 Database Schema

The system uses a relational schema designed for scalability:
- **User:** Authentication and ownership.
- **Employee:** Team member details.
- **Subscription:** Software tool details and billing.
- **EmployeeSubscription:** A join table managing the M:N relationship between users and tools.

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

<div align="center">
  <p>Built with ❤️ for Local-First Development</p>
</div>
