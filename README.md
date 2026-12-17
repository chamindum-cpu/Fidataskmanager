# FIDA Task Manager

Multi-tenant **Task & Project Management** platform built with **ASP.NET Core 8 Web API (Clean Architecture + OOP)**, **React + Vite (FIDA CRM Theme)**, **SignalR**, and **MS SQL Server**.

## Architecture

- **`backend/`** — Clean Architecture .NET 8 Solution (`FidaTaskManager.slnx`)
  - `FidaTaskManager.Domain` — Entities, Enums, Domain Exceptions, Repository & Security Interfaces (1 type per file)
  - `FidaTaskManager.Application` — Immutable DTOs, FluentValidation rules, OOP Services (including Critical Path Method Gantt engine)
  - `FidaTaskManager.Infrastructure` — Multi-tenant SQL Server routing (`SmartHRIS_CompanyDB.dbo.ClientDatabaseTaskManager`), Dapper parameterized repositories, BCrypt-12 / JWT / HTML Sanitizer
  - `FidaTaskManager.Api` — REST Controllers (`/api/v1/*`), Tenant Isolation & Security Headers Middleware, SignalR `NotificationHub`, Swagger UI
  - `sql/` — Idempotent SQL Server scripts for central multi-tenant registry & additive security/audit tables
- **`frontend/`** — React 18 + Vite (FIDA CRM 4-color Light & Dark Theme)
  - URL-based multi-tenant `clientCode` portal (`?clientCode=FIDA`)
  - Dashboard (KPIs, Kanban Card / List / Progress views, Project & FIDA Sign-Off modals)
  - Hierarchical Subtasks with Project Overview Charts, Live Time Tracker, Comments, Milestones & Rich Add Sub Task modal
  - Interactive Gantt Chart & Critical Path (drag-to-move, edge resize, drag-to-draw SVG dependency lines, exact Date & Time editor)
  - Task Schedule Calendar, Personal To-Do Manager, My Projects & Tasks, Template Library, Unified Admin Management Hub (Task Matrix, Clients & Contacts, Documents, Holidays, Users, Client DBs, Audit Logs), and Profile

## Getting Started

### 1. Configure Backend Secrets (.NET User Secrets)
```powershell
cd backend/src/FidaTaskManager.Api
dotnet user-secrets init
dotnet user-secrets set "Database:Server" "<SQL_SERVER_HOST>"
dotnet user-secrets set "Database:Port" "35566"
dotnet user-secrets set "Database:UserId" "<SQL_USER>"
dotnet user-secrets set "Database:Password" "<SQL_PASSWORD>"
dotnet user-secrets set "Database:CentralDatabase" "SmartHRIS_CompanyDB"
dotnet user-secrets set "Jwt:SecretKey" "<STRONG_32+_CHAR_SECRET>"
dotnet run
```

### 2. Run Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5174/login?clientCode=FIDA`**.
