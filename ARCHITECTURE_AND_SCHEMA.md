# NEXUS CRM — Architecture & Database Relationship Design

## 1. System Architecture

NEXUS CRM follows a decoupled, enterprise-grade 3-tier architecture:

```
┌──────────────────────────────────────────────────────────────────────┐
│                        FRONTEND (React + Vite)                       │
│  JSX · Tailwind CSS · Framer Motion · Recharts · Lucide · Axios      │
│  AuthContext · ToastContext · Role-based Route Guards · Layout Shell │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │ HTTPS / REST JSON + JWT Bearer
┌─────────────────────────────────▼────────────────────────────────────┐
│                    BACKEND (Spring Boot 3.4 / Java 21)               │
│  Security Filter Chain (JWT) -> Controllers -> Services -> Repos     │
│  DTO Mapping · Bean Validation · GlobalExceptionHandler · RBAC       │
└─────────────────────────────────┬────────────────────────────────────┘
                                  │ JDBC / Spring Data JPA (Hibernate)
┌─────────────────────────────────▼────────────────────────────────────┐
│                          DATABASE (MySQL 8.0)                        │
│  Normalized Relational Schema · Foreign Keys · Indexes · Soft Delete │
└──────────────────────────────────────────────────────────────────────┘
```

## 2. Project Directory Structure

```text
CRM/
├── docker-compose.yml                 # Optional MySQL 8.0 container setup
├── README.md                          # Complete setup, API docs, credentials
├── ARCHITECTURE_AND_SCHEMA.md         # This design document
├── backend/
│   ├── pom.xml
│   ├── .env.example
│   └── src/main/
│       ├── resources/
│       │   ├── application.yml
│       │   └── db/migration/
│       │       └── V1__init_schema.sql
│       └── java/com/nexus/crm/
│           ├── NexusCrmApplication.java
│           ├── config/                # SecurityConfig, CorsConfig, OpenApiConfig, DataSeeder
│           ├── security/              # JwtTokenProvider, JwtAuthenticationFilter, UserPrincipal, CustomUserDetailsService
│           ├── exception/             # GlobalExceptionHandler, ResourceNotFoundException, BadRequestException, ApiError
│           ├── entity/                # JPA entities (BaseEntity with createdAt, updatedAt, deleted)
│           ├── dto/                   # Request/Response DTOs grouped by domain
│           ├── repository/            # Spring Data JPA repositories with Specifications/custom queries
│           ├── service/               # Business logic interfaces & implementations
│           └── controller/            # REST API controllers (/api/v1/...)
└── frontend/
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── index.html
    ├── .env.example
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css                  # Warm white/light grey theme tokens, typography
        ├── api/                       # Axios instance + domain API modules
        ├── context/                   # AuthContext, ToastContext, NotificationContext
        ├── hooks/                     # useDebounce, usePagination
        ├── utils/                     # formatters, csv helpers, role permissions
        ├── components/
        │   ├── layout/                # AppShell, Sidebar, TopNavbar, Breadcrumbs, GlobalSearch
        │   ├── ui/                    # Modal, ConfirmDialog, Table, Pagination, Skeleton, Badge, EmptyState, Tabs
        │   └── charts/                # RevenueChart, FunnelChart, PipelineChart
        └── pages/
            ├── auth/                  # Login, Register, ForgotPassword
            ├── dashboard/             # DashboardPage
            ├── leads/                 # LeadsPage, LeadDetailModal, LeadImportModal
            ├── customers/             # CustomersPage, CustomerProfilePage
            ├── pipeline/              # PipelinePage (Drag-and-Drop Kanban + Analytics)
            ├── tasks/                 # TasksPage (List + Calendar + Timeline)
            ├── employees/             # EmployeesPage
            ├── communication/         # CommunicationCenterPage
            ├── reports/               # ReportsPage
            └── settings/              # SettingsPage
```

## 3. Database Relationship Design (MySQL 8.0)

### Core Tables & Relationships

1. **`roles`** (`id`, `name`, `description`, `permissions_json`)
   - `SUPER_ADMIN`, `CRM_ADMIN`, `SALES_MANAGER`, `SALES_REP`, `SUPPORT_EXECUTIVE`
2. **`departments`** (`id`, `name`, `description`, `manager_id`)
3. **`users`** (`id`, `email`, `password_hash`, `full_name`, `role_id` -> `roles.id`, `avatar_url`, `is_active`, `deleted`)
4. **`employees`** (`id`, `user_id` -> `users.id` [1:1], `department_id` -> `departments.id`, `job_title`, `phone`, `hire_date`, `monthly_target`, `status`, `deleted`)
5. **`companies`** (`id`, `name`, `industry`, `website`, `phone`, `address`, `city`, `country`, `annual_revenue`, `employee_count`, `deleted`)
6. **`customers`** (`id`, `first_name`, `last_name`, `email`, `phone`, `company_id` -> `companies.id`, `segment`, `status`, `lifetime_value`, `assigned_manager_id` -> `employees.id`, `lead_source`, `notes`, `deleted`)
7. **`leads`** (`id`, `name`, `company_name`, `email`, `phone`, `source`, `status`, `priority`, `score`, `expected_value`, `notes`, `assigned_to_id` -> `employees.id`, `converted_customer_id` -> `customers.id`, `deleted`)
8. **`pipeline_stages`** (`id`, `name`, `display_order`, `default_probability`, `color`, `is_closed_won`, `is_closed_lost`)
9. **`deals`** (`id`, `title`, `amount`, `stage_id` -> `pipeline_stages.id`, `probability`, `expected_close_date`, `customer_id` -> `customers.id`, `company_id` -> `companies.id`, `assigned_to_id` -> `employees.id`, `lead_id` -> `leads.id`, `description`, `closed_at`, `deleted`)
10. **`tasks`** (`id`, `title`, `description`, `due_date`, `priority`, `status`, `reminder_at`, `assigned_to_id` -> `employees.id`, `created_by_id` -> `users.id`, `related_customer_id` -> `customers.id`, `related_lead_id` -> `leads.id`, `related_deal_id` -> `deals.id`, `completed_at`, `deleted`)
11. **`activities`** (`id`, `type` [CALL, MEETING, EMAIL, FOLLOW_UP, NOTE, SYSTEM], `subject`, `description`, `activity_date`, `duration_minutes`, `outcome`, `performed_by_id` -> `employees.id`, `customer_id` -> `customers.id`, `lead_id` -> `leads.id`, `deal_id` -> `deals.id`)
12. **`notes`** (`id`, `content`, `author_id` -> `users.id`, `customer_id` -> `customers.id`, `lead_id` -> `leads.id`, `deal_id` -> `deals.id`, `is_internal`)
13. **`documents`** (`id`, `file_name`, `file_type`, `file_size`, `file_url`, `uploaded_by_id` -> `users.id`, `customer_id` -> `customers.id`)
14. **`notifications`** (`id`, `user_id` -> `users.id`, `title`, `message`, `type`, `is_read`, `link`)
15. **`audit_logs`** (`id`, `user_id` -> `users.id`, `action`, `entity_type`, `entity_id`, `details`, `ip_address`)
16. **`system_settings`** (`id`, `setting_key`, `setting_value`, `category`)
17. **`lead_statuses`** (`id`, `name`, `display_order`, `color`, `is_default`, `is_converted`)
18. **`password_reset_tokens`** (`id`, `user_id` -> `users.id`, `token`, `expires_at`, `used`)

All mutable business tables include `created_at`, `updated_at`, and `deleted` (soft-delete flag) where appropriate, with indexes on foreign keys, status columns, emails, and timestamps.
