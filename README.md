# NEXUS CRM — Enterprise Customer Relationship Management Platform

NEXUS CRM is a full-stack, production-grade enterprise CRM SaaS platform built with **React (Vite, JSX, Tailwind CSS, Recharts, Framer Motion)** and **Java 21 + Spring Boot 3.4 + Spring Security (JWT) + Spring Data JPA + Flyway + MySQL 8.0**.

---

## 1. Prerequisites

- **Java 21+** (JDK 21 or newer)
- **Apache Maven 3.9+**
- **Node.js 20+** and **npm**
- **MySQL 8.0** (local installation or Docker)

---

## 2. Database Setup (MySQL 8.0)

### Option A: Docker Compose (Recommended)
```bash
docker compose up -d
```
This starts MySQL 8.0 on port `3306` with database `nexus_crm`, user `nexus_user`, and password `nexus_password`.

### Option B: Local MySQL 8.0
Run the following SQL in your local MySQL 8.0 instance:
```sql
CREATE DATABASE IF NOT EXISTS nexus_crm CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'nexus_user'@'localhost' IDENTIFIED BY 'nexus_password';
GRANT ALL PRIVILEGES ON nexus_crm.* TO 'nexus_user'@'localhost';
FLUSH PRIVILEGES;
```
Flyway (`V1__init_schema.sql`) automatically creates all 18 normalized tables, foreign keys, and indexes on backend startup, and `DataSeeder` seeds realistic enterprise data on first launch.

---

## 3. Environment Configuration

Copy `.env.example` to `.env` in both `backend/` and `frontend/` if you want to override defaults:

**Backend (`backend/.env.example`)**
- `DB_URL` (default: `jdbc:mysql://localhost:3306/nexus_crm?...`)
- `DB_USER` (default: `nexus_user`)
- `DB_PASSWORD` (default: `nexus_password`)
- `JWT_SECRET` (256-bit+ signing key)
- `JWT_EXPIRATION_MS` (default: `86400000` — 24 hours)
- `CORS_ALLOWED_ORIGINS` (default: `http://localhost:5173,http://127.0.0.1:5173`)

**Frontend (`frontend/.env.example`)**
- `VITE_API_BASE_URL` (default: `http://localhost:8080/api/v1`)

---

## 4. Running Locally

### Start Backend
```bash
cd backend
mvn spring-boot:run
```
Backend runs on `http://localhost:8080`.
Swagger / OpenAPI UI: `http://localhost:8080/swagger-ui.html`

### Start Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

## 5. Test Credentials (All 5 Enterprise Roles)

All seeded accounts use the password: **`Password@123`**

| Role | Name | Email | Access Scope |
| :--- | :--- | :--- | :--- |
| **Super Admin** | Alex Mercer | `alex.mercer@nexuscrm.io` | Full platform, settings, reports, users, all CRM modules |
| **CRM Administrator** | Priya Nair | `priya.nair@nexuscrm.io` | User/employee management, settings, reports, all CRM modules |
| **Sales Manager** | Marcus Vance | `marcus.vance@nexuscrm.io` | Team pipeline, leads, customers, tasks, reports, employees view |
| **Sales Representative** | Elena Rostova | `elena.rostova@nexuscrm.io` | Leads, customers, deals pipeline, tasks, communication |
| **Support Executive** | Sophia Patel | `sophia.patel@nexuscrm.io` | Customers view, tasks, communication center |

---

## 6. REST API Documentation

Base URL: `/api/v1` (All endpoints except `/auth/login`, `/auth/register`, `/auth/forgot-password`, `/auth/reset-password` require `Authorization: Bearer <jwt>`).

- **Authentication**: `POST /auth/login`, `POST /auth/register`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me`
- **Dashboard & Search**: `GET /dashboard`, `GET /search?q=`, `GET /notifications`, `PATCH /notifications/{id}/read`, `PATCH /notifications/read-all`
- **Leads**: `GET /leads`, `POST /leads`, `PUT /leads/{id}`, `DELETE /leads/{id}`, `POST /leads/{id}/convert`, `GET /leads/export`, `POST /leads/import`
- **Customers**: `GET /customers`, `GET /customers/all`, `GET /customers/{id}/profile`, `POST /customers`, `PUT /customers/{id}`, `DELETE /customers/{id}`, `POST /customers/{id}/notes`, `POST /customers/{id}/documents`, `DELETE /customers/documents/{docId}`
- **Sales Pipeline & Deals**: `GET /deals/board`, `POST /deals`, `PUT /deals/{id}`, `PATCH /deals/{id}/stage`, `DELETE /deals/{id}`
- **Tasks & Calendar**: `GET /tasks`, `GET /tasks/calendar`, `POST /tasks`, `PUT /tasks/{id}`, `PATCH /tasks/{id}/toggle`, `DELETE /tasks/{id}`
- **Communication Center**: `GET /communication`, `POST /communication`
- **Employees & Departments**: `GET /employees`, `GET /employees/all`, `POST /employees`, `PUT /employees/{id}`, `DELETE /employees/{id}`, `GET /employees/departments`, `POST /employees/departments`
- **Reports & Analytics**: `GET /reports?startDate=&endDate=`, `GET /reports/export`
- **Settings**: `GET /settings`, `PUT /settings`, `POST /settings/lead-statuses`, `DELETE /settings/lead-statuses/{id}`, `POST /settings/pipeline-stages`, `DELETE /settings/pipeline-stages/{id}`
