# 🏡 Kutumbh FMS — Digital Family Register & Census Engine

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-4.x-000000?style=for-the-badge&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5.3-7952B3?style=for-the-badge&logo=bootstrap&logoColor=white)

A production-grade, enterprise-ready **Digital Family Register (परिवार रजिस्टर)** and **Census Lifecycle Management System** built for **Gram Panchayat Rustampur (Ballia, Uttar Pradesh)**. Engineered with a decoupled Clean Layered Architecture, relational MySQL ACID transactions, cryptographic token generation, and a modular Bootstrap 5 Admin Panel.

---

## 🏛️ System Architecture

The application follows a decoupled, **Clean Layered Architecture** enforcing Separation of Concerns (SoC) and DRY principles:

```text
[ HTTP Request ]
       │
       ▼
[ Security Middlewares ] ──► Helmet, CORS, Rate Limiting (100 req / 15 min)
       │
       ▼
[ Routing Layer ]        ──► src/routes/        (REST API Endpoints & Multer Upload)
       │
       ▼
[ Controller Layer ]     ──► src/controllers/   (Request Orchestration & Validation)
       │
       ▼
[ Service Layer ]        ──► src/services/      (MySQL ACID Transactions & Business Logic)
       │
       ▼
[ Data Access Layer ]    ──► src/config/mysql.js (mysql2/promise Connection Pool)
       │
       ▼
[ Central Error Handler ]──► Standardized JSON API Response Contract
```

---

## ✨ Key Features & Technical Standards

* **Relational ACID Transactions (`mysql2`):** Uses explicit transaction runners (`src/lib/transactionRunner.js`) for atomic family + multi-member registration, head succession handovers, and bulk spreadsheet imports with automatic rollback on failure.
* **Cryptographic Token & Member ID Engine:** Generates collision-resistant family tokens (`BAL-YYYY-XXXXXX`) and sequential member IDs (`BAL-YYYY-XXXXXX-M01`) using native Node.js `crypto`.
* **34-Column Census Bulk Import:** Supports `.xlsx` and `.csv` bulk ingestion mapped to the standard `जनगणना_डेटा` schema with duplicate handling and transaction safety.
* **Modular Admin Panel UI (Bootstrap 5 + DataTables):**
  * **Main Dashboard (`public/index.html`):** Instant client-side search, sorting, and pagination via Bootstrap 5 DataTables with summary metrics and read-only family detail popups.
  * **Dedicated Registration Page (`public/add-family.html`):** Full-page multi-member family registration with dynamic member rows.
  * **Dedicated Management Page (`public/manage-family.html`):** Add, edit, update, or deactivate members, verify family records, and execute Head Succession workflows.
  * **Bilingual Form Options (`public/js/form-options.js`):** Standardized Hindi + English dropdowns for relationships, education levels, and occupations with custom `"Other"` input support.
* **Interactive API Documentation:** Built-in Swagger UI available at `/api-docs`.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Runtime & Backend** | Node.js, Express.js |
| **Database** | MySQL 8.0 (`utf8mb4`), `mysql2/promise` |
| **Containerization** | Docker & Docker Compose (`kutumbh_mysql`) |
| **Frontend UI** | HTML5, CSS3, Bootstrap 5.3, Bootstrap Icons, jQuery DataTables |
| **Validation & Security** | Zod, Helmet, CORS, Express Rate Limit |
| **File Processing & Docs** | Multer, XLSX (SheetJS), Swagger UI |

---

## 📂 Project Structure

```text
kutumbh-fms/
├── public/                     # Frontend Admin Panel (Static Assets)
│   ├── css/style.css           # Custom UI styling
│   ├── js/
│   │   ├── app.js              # Dashboard DataTables & Read-Only View Modal
│   │   ├── add-family.js       # Standalone Family Registration logic
│   │   ├── manage-family.js    # Member Edit, Update, Delete & Succession logic
│   │   └── form-options.js     # Shared Bilingual Dropdowns & "Other" handler
│   ├── index.html              # Main Dashboard
│   ├── add-family.html         # Add New Family Page
│   └── manage-family.html      # Manage & Edit Family Page
├── scripts/
│   └── init_mysql.sql          # MySQL 8.0 Schema & utf8mb4 DDL
├── src/
│   ├── config/                 # MySQL Pool & Swagger Configuration
│   ├── controllers/            # HTTP Route Handlers
│   ├── lib/                    # Transaction Runner & Shared Helpers
│   ├── middlewares/            # Error Handler & Security Middlewares
│   ├── routes/                 # API v1 Routes (/families, /members, /census)
│   ├── services/               # Core Business Logic
│   ├── utils/                  # Cryptographic Token & ID Generators
│   └── validations/            # Zod Input Schemas
├── docker-compose.yml          # MySQL 8.0 Container Setup
├── .env.example                # Environment Variables Template
└── package.json
```

---

## 🚀 Getting Started

### 1. Clone the Repository
```bash
git clone https://github.com/<your-username>/kutumbh-fms.git
cd kutumbh-fms
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory:
```env
PORT=5000
NODE_ENV=development
DISTRICT_PREFIX=BAL

DB_HOST=localhost
DB_PORT=3306
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=kutumbh_fms
```

### 3. Start MySQL Container & Initialize Schema
```bash
docker-compose up -d
```

### 4. Run the Application
```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

* **Admin Dashboard:** `http://localhost:5000`
* **Swagger API Docs:** `http://localhost:5000/api-docs`

---

## 🔗 Core API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/families` | List families with pagination & filters |
| `POST` | `/api/v1/families` | Register a new family with multiple members |
| `GET` | `/api/v1/families/:token` | Get complete family profile & active members |
| `PATCH` | `/api/v1/families/:token/status` | Update verification status (`VERIFIED` / `REJECTED`) |
| `POST` | `/api/v1/members/:token` | Add a new member to an existing family |
| `PUT` | `/api/v1/members/:memberRefId` | Update existing member details |
| `DELETE` | `/api/v1/members/:memberRefId` | Deactivate member or trigger Head Succession |
| `POST` | `/api/v1/census/import` | Bulk upload 34-column Excel/CSV census file |

---

## 👨‍💻 Author

**Praveen Kumar** — Gram Panchayat Rustampur, Ballia (Uttar Pradesh)