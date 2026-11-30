# HelpDesk

A role-based help desk platform built with **ASP.NET Core 8 MVC**. It lets users submit and track complaints, technicians manage and resolve them, and administrators oversee users, assignments, analytics, and exports. The interface uses a premium SaaS design with glassmorphism, scroll animations, and real-time SignalR notifications.

---

## Table of Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
- [Demo Accounts](#demo-accounts)
- [Configuration](#configuration)
- [Roles and Access Control](#roles-and-access-control)
- [Application Structure](#application-structure)
- [Domain Model and Workflow](#domain-model-and-workflow)
- [Main Routes](#main-routes)
- [Database and Migrations](#database-and-migrations)
- [Build and Run](#build-and-run)
- [Troubleshooting](#troubleshooting)
- [Demo Checklist](#demo-checklist)
- [Changelog](CHANGELOG.md)

---

## Features

### Shared
- Public landing page with marketing hero and feature sections.
- Secure authentication with ASP.NET Core Identity, password policy, and antiforgery protection.
- Responsive Bootstrap 5 layout with a collapsible sidebar and role-aware navigation.
- Premium UI: AOS scroll reveals, SweetAlert2 dialogs, Bootstrap Icons, Inter/Poppins typography, glassmorphism cards, glowing buttons, 3D hover lift, animated login, and a custom dark scrollbar.
- Real-time notifications with SignalR, persisted in the database, displayed as a bell dropdown with unread badge and toast popups.

### Utilisateur (User)
- Create, edit, and delete only their own complaints while they are not yet processed.
- Track complaint status and view assigned technician and corrective actions.
- Approve or reject a proposed solution; rejection returns the complaint to processing.
- Rate a closed complaint from 1 to 5 stars with an optional comment (`"Soumettre l'évaluation"`).
- Personal dashboard with status counters and a Chart.js doughnut chart.

### Technicien (Technician)
- Browse unassigned complaints and claim them.
- View assigned complaints, filter by status, and add corrective actions.
- Update status to `EnCoursDeTraitement`, `Resolue`, or `PasDeSolution`.
- Close a complaint only after the user has approved the solution.
- Personal dashboard with monthly resolution bar chart, average rating (`"Ma note moyenne"`), and recent feedback.

### Admin
- Platform dashboard with user/technician/complaint counters and a Chart.js type distribution pie chart.
- List, edit, and delete users; change roles through `UserManager` role APIs.
- View all complaints and assign or unassign technicians.
- Export complaints to Excel (`"Exporter en Excel"`) and PDF (`"Exporter en PDF"`).

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Framework | ASP.NET Core 8 MVC, Razor Views |
| Data | Entity Framework Core 8, SQL Server / LocalDB |
| Identity | ASP.NET Core Identity with `ApplicationUser` |
| Real-time | SignalR 8 (`/notificationHub`) |
| Reporting | ClosedXML `0.105.1`, QuestPDF `2026.9.2` (Community license) |
| Frontend | Bootstrap 5, Chart.js `4.4.4`, AOS `2.3.4`, SweetAlert2 `11` |
| Styling | Bootstrap Icons, Google Fonts (Inter / Poppins), custom CSS |
| Language | C# 12, Razor, JavaScript, Bootstrap CSS utilities |

---

## Prerequisites

- [.NET SDK 8.0](https://dotnet.microsoft.com/download/dotnet/8.0)
- SQL Server LocalDB (included with Visual Studio on Windows) or an accessible SQL Server instance
- EF Core CLI tools (for migrations):

```bash
dotnet tool install --global dotnet-ef --version 8.0.0
```

- A modern browser with internet access for CDN-hosted libraries (AOS, SweetAlert2, Chart.js, SignalR client, fonts, icons). The UI degrades gracefully if AOS is unavailable.

---

## Getting Started

```bash
# 1. Open the project directory
cd HelpDesk

# 2. Restore NuGet packages
dotnet restore

# 3. Apply all pending database migrations
dotnet ef database update

# 4. Run the application with the HTTP development profile
dotnet run --launch-profile http
```

Open **http://localhost:5171** in your browser.

The database is created automatically from migrations on first update. Roles and demo accounts are seeded at startup by `Data/IdentitySeeder.cs`.

---

## Demo Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@helpdesk.com` | `Admin@123` |
| Utilisateur | `utilisateur@helpdesk.local` | `User@12345` |
| Technicien | `technicien@helpdesk.local` | `Tech@12345` |

> These credentials are intended for local demonstration only. Replace them before any real deployment. The `Utilisateur` and `Technicien` accounts are read from `appsettings.Development.json`; the admin account is defined in `Data/IdentitySeeder.cs`.

---

## Configuration

### Connection string

`appsettings.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=(localdb)\\mssqllocaldb;Database=HelpDeskDb;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True"
  }
}
```

Change `DefaultConnection` to point at another SQL Server instance if LocalDB is unavailable.

### Launch profiles

`Properties/launchSettings.json` defines:

| Profile | URL |
| --- | --- |
| `http` | `http://localhost:5171` |
| `https` | `https://localhost:7128` and `http://localhost:5171` |
| `IIS Express` | `http://localhost:50667` |

### Identity settings

Configured in `Program.cs`: unique emails, confirmed accounts not required, password must contain digit/lowercase/uppercase/non-alphanumeric and be at least 8 characters, 8-hour sliding cookie, login path `/Account/Login`, access-denied path `/Account/AccessDenied`.

There is **no global authorization policy**: anonymous visitors can reach the landing page. Protection is applied per controller/action.

---

## Roles and Access Control

| Area | Allowed roles | Notes |
| --- | --- | --- |
| `Home/Index`, `Home/Privacy`, `Home/Error` | Public | Landing page remains anonymous. |
| `Account/Login`, `Account/Register`, `Account/AccessDenied` | Public | Authentication endpoints. |
| `Admin/*` | `Admin` | `[Authorize(Roles = "Admin")]` on the controller. |
| `User/*` | `Utilisateur` | Ownership checks on every complaint action. |
| `Reclamation/*` | `Utilisateur` | Legacy user module kept for compatibility. |
| `Technician/*` | `Technicien` | Only assigned complaints can be modified. |
| `Notifications/*`, `/notificationHub` | Authenticated | Users only ever read their own notifications. |

Resource-level checks complement role checks: users cannot edit or delete another user's complaint, and technicians cannot act on complaints that are not assigned to them.

---

## Application Structure

```text
HelpDesk/
├── Controllers/
│   ├── AccountController.cs        # Login, registration, profile, access denied
│   ├── AdminController.cs          # Dashboard, users, assignments, exports
│   ├── HomeController.cs           # Public landing page, privacy, legacy dashboards
│   ├── NotificationsController.cs  # Recent / mark-as-read JSON endpoints
│   ├── ReclamationController.cs    # Legacy user complaint module
│   ├── TechnicianController.cs     # Claim, actions, status, closure
│   └── UserController.cs           # Canonical user complaint module + ratings
├── Data/
│   ├── AppDbContext.cs             # Identity + domain DbSets and configuration
│   └── IdentitySeeder.cs           # Roles and demo account seeding
├── Hubs/
│   └── NotificationHub.cs          # SignalR hub + user id provider
├── Migrations/                     # InitialIdentity, InitialCreate, Notifications, AverageRating
├── Models/
│   ├── ApplicationUser.cs
│   ├── CorrectiveAction.cs
│   ├── Notification.cs
│   ├── Reclamation.cs
│   └── Enums/ReclamationStatus.cs
├── Services/
│   ├── ExportService.cs            # ClosedXML + QuestPDF generation
│   └── NotificationService.cs      # Persist + push notifications
├── ViewModels/                     # Typed view models per screen
├── Views/
│   ├── Account/ Admin/ Home/ Reclamation/ Technician/ User/
│   └── Shared/                     # Layout, sidebar, auth visual, partials
├── wwwroot/
│   ├── css/site.css                # Premium theme and animation styles
│   └── js/site.js                  # AOS, SweetAlert2, sidebar, SignalR client
├── appsettings.json
├── appsettings.Development.json
└── Program.cs                      # DI, Identity, SignalR, routing, seeding
```

---

## Domain Model and Workflow

### Complaint lifecycle

```text
PasEncoreTraitee
      │  (technician claims or admin assigns)
      ▼
EnCoursDeTraitement ──► Resolue ──► (user approves) ──► Cloturee ──► rating 1–5
      │                    │
      │                    └──────► (user rejects) ──► EnCoursDeTraitement
      └──► PasDeSolution
```

`ReclamationStatus` values: `PasEncoreTraitee`, `EnCoursDeTraitement`, `Resolue`, `PasDeSolution`, `Approuvee`, `Desapprouvee`, `Cloturee`.

- Complaint codes are generated server-side as `HD-{year}-{sequence:000}` (for example `HD-2026-001`).
- Closure requires `IsApproved == true`, set when the user accepts the solution.
- A 1–5 star rating is accepted only once, and only for a closed complaint owned by the user.
- The technician's `AverageRating` is recalculated from all rated assigned complaints.

### Notification triggers

| Event | Recipient |
| --- | --- |
| New complaint created | All technicians |
| Complaint assigned by admin | Assigned technician |
| Status set to `Resolue` | Complaint owner |
| Complaint closed | Complaint owner |

Notifications are saved to the `Notifications` table first, then pushed through SignalR. If the client is offline, the notification remains available through `/Notifications/Recent`.

### Notifications API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/Notifications/Recent` | Last 8 notifications and unread count |
| `POST` | `/Notifications/MarkRead/{id}` | Mark one notification as read |
| `POST` | `/Notifications/MarkAllRead` | Mark all notifications as read |
| SignalR | `/notificationHub` | `ReceiveNotification` client event |

---

## Main Routes

| Route | Description |
| --- | --- |
| `/` | Public landing page |
| `/Account/Login`, `/Account/Register` | Authentication |
| `/Admin/Dashboard` | Admin analytics and counters |
| `/Admin/Users`, `/Admin/EditUser/{id}` | User management |
| `/Admin/Complaints` | All complaints and technician assignment |
| `/Admin/ExportToExcel`, `/Admin/ExportToPdf` | Complaint reports |
| `/User/Dashboard`, `/User/MyReclamations`, `/User/Create` | User workspace |
| `/User/Details/{id}`, `/User/Rate/{id}` | Details, approval, rating |
| `/Technician/Dashboard`, `/Technician/AvailableReclamations` | Technician workspace |
| `/Technician/Details/{id}`, `/Technician/AddAction` | Processing and corrective actions |

Exports are named `reclamations_{yyyyMMdd_HHmm}.xlsx` / `.pdf` and include code, title, creator, technician, status, and date.

---

## Database and Migrations

Migrations are stored in `Migrations/`:

| Migration | Purpose |
| --- | --- |
| `20261121140001_InitialIdentity` | ASP.NET Identity schema |
| `20261121140721_InitialCreate` | Complaints and corrective actions |
| `20261124212751_AddNotifications` | Notification storage |
| `20261125180025_AddAverageRatingToUser` | Rating fields and technician average |

Apply pending migrations:

```bash
dotnet ef database update
```

After modifying a model, create and apply a new migration:

```bash
dotnet ef migrations add <MigrationName>
dotnet ef database update
```

To inspect migration state:

```bash
dotnet ef migrations list
```

---

## Build and Run

```bash
# Restore
dotnet restore

# Build
dotnet build

# Run (HTTP profile)
dotnet run --launch-profile http

# Run (HTTPS profile)
dotnet run --launch-profile https
```

If the app is already running and Windows locks the build output, stop it first. Alternatively, build to a separate output path:

```bash
dotnet build --no-restore -p:OutputPath=C:\Temp\HelpDeskBuild\ -p:UseAppHost=false
```

After UI changes, use `Ctrl + F5` in the browser to bypass cached CSS/JS.

---

## Troubleshooting

| Symptom | Resolution |
| --- | --- |
| `Invalid column name 'AverageRating'` on startup | Run `dotnet ef database update` to apply `AddAverageRatingToUser`. |
| `MSB3021` / `MSB3027` file locked during build | Stop the running app or build to a temp `OutputPath` with `UseAppHost=false`. |
| Notification badge does not update | Confirm the SignalR client CDN is reachable; notifications still load via `/Notifications/Recent`. |
| HTTPS certificate warning | Run `dotnet dev-certs https --trust` or use the `http` launch profile. |
| Login page styling looks unstyled | Check that CDN resources (Bootstrap Icons, fonts, AOS, SweetAlert2) are reachable, then hard-refresh. |
| Demo login fails | Verify the database was updated and the seeder ran; check credentials in the demo account table. |

---

## Demo Checklist

1. Run `dotnet ef database update` and confirm all four migrations are applied.
2. Start the app with `dotnet run --launch-profile http`.
3. Open `http://localhost:5171` and hard-refresh with `Ctrl + F5`.
4. Log in as each role and verify the role-specific dashboard and sidebar.
5. Create a complaint as `Utilisateur`; confirm technicians receive a notification.
6. Assign it as `Admin` or claim it as `Technicien`, add a corrective action, and mark it resolved.
7. Approve the solution as `Utilisateur`, close it as `Technicien`, then submit a star rating.
8. Export complaints as Excel and PDF from `/Admin/Complaints`.

---

## License and Notes

This project was prepared as a final defense demonstration application. QuestPDF is used with `LicenseType.Community` configured in `Services/ExportService.cs`; review licensing before commercial use. Replace seeded demo credentials and connection strings before deployment.
